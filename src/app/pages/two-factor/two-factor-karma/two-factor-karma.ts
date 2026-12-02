import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { catchError, EMPTY, exhaustMap, filter, finalize, Observable, Subject, tap } from 'rxjs';
import { TwoFactorAuthService } from '@services/auth/two-factor-auth.service';
import { UserStore } from '@services/auth/user.store';
import { AlertService } from '@services/ui/alert.service';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoaderService } from '@services/ui/loader.service';
import { HttpErrorResponse } from '@angular/common/http';
import { IDataResponse } from '@interfaces/api/i-response';
import { IAuthIdentity } from '@interfaces/api/identity/i-auth.identity';
import { Paths } from '@data/menu-data';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatError, MatFormField, MatHint, MatInput, MatLabel } from '@angular/material/input';
import { MatIcon } from '@angular/material/icon';
import { PENDING_KEY } from '@app/shared/constants/twofactor.constants';

@Component({
  selector: 'two-factor-karma',
  imports: [
    MatButton,
    MatCheckbox,
    MatError,
    MatFormField,
    MatHint,
    MatIcon,
    MatInput,
    MatLabel,
    ReactiveFormsModule,
  ],
  templateUrl: './two-factor-karma.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './two-factor-karma.scss',
})
export default class TwoFactorKarma {
  private submit$ = new Subject<void>();
  private submitRecovery$ = new Subject<void>();

  private readonly twoFactorService = inject(TwoFactorAuthService);

  userStore = inject(UserStore);
  alertService = inject(AlertService);
  formBuilder = inject(FormBuilder);
  router = inject(Router);
  loader = inject(LoaderService);

  form: FormGroup = this.formBuilder.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    rememberMe: [false],
  });

  recoveryForm: FormGroup = this.formBuilder.group({
    recoveryCode: ['', [Validators.required, Validators.minLength(8)]],
  });

  userEmail = signal<string>('');
  readonly isRecoveryMode = signal<boolean>(false);

  constructor() {
    this.loader.hide();

    const pending = this.resolvePending();
    if (!pending) {
      // 대기 정보가 없다 = 비밀번호 단계를 거치지 않았거나 세션이 지났다
      void this.router.navigate(['Login']);
      return;
    }

    this.userEmail.set(pending.email);
    this.bindCodeSubmit(pending);
    this.bindRecoverySubmit(pending);
  }

  // ── 파이프라인 ───────────────────────────────────

  private bindCodeSubmit(pending: IPendingTwoFactor): void {
    this.submit$
      .pipe(
        filter(() => this.isValid(this.form)),
        tap(() => this.loader.show()),
        exhaustMap(() => {
          const { code, rememberMe } = this.form.value;
          return this.twoFactorService
            .login2FA(pending.email, pending.twoFactorToken, code, !!rememberMe)
            .pipe(
              catchError((err: HttpErrorResponse) =>
                this.handleFailure(err, '인증 실패', '인증 코드가 올바르지 않습니다.', () =>
                  this.form.patchValue({ code: '' }),
                ),
              ),
              finalize(() => this.loader.hide()),
            );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((res) => void this.onLoggedIn(res, '2단계 인증에 성공했습니다.'));
  }

  private bindRecoverySubmit(pending: IPendingTwoFactor): void {
    this.submitRecovery$
      .pipe(
        filter(() => this.isValid(this.recoveryForm)),
        tap(() => this.loader.show()),
        exhaustMap(() =>
          this.twoFactorService
            .signInWithRecoveryCode(
              pending.email,
              pending.twoFactorToken,
              this.recoveryForm.value.recoveryCode,
            )
            .pipe(
              catchError((err: HttpErrorResponse) =>
                this.handleFailure(err, '복구 코드 인증 실패', '복구 코드가 올바르지 않습니다.', () =>
                  this.recoveryForm.patchValue({ recoveryCode: '' }),
                ),
              ),
              finalize(() => this.loader.hide()),
            ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((res) => void this.onLoggedIn(res, '복구 코드로 로그인에 성공했습니다.'));
  }


  // ── 결과 처리 ───────────────────────────────────

  /** 토큰 저장/유저 로드(finalizeLogin)는 TwoFactorAuthService 가 이미 처리했다. 여기서는 화면만 담당. */
  private async onLoggedIn(res: IDataResponse<IAuthIdentity>, fallbackMessage: string): Promise<void> {
    if (!res.isSuccess) {
      this.alertService.openSheet([{ title: '실패', content: res.message }]);
      return;
    }

    this.clearPending();
    this.alertService.openSheet([{ title: '로그인 완료', content: res.message || fallbackMessage }]);
    await this.router.navigate([Paths.Home.url]);
  }

  private handleFailure(
    err: HttpErrorResponse,
    title: string,
    fallback: string,
    resetInput: () => void,
  ): Observable<never> {
    this.alertService.openSheet([{ title, content: err.error?.message || fallback }]);

    if (err.status === 401) {
      // 대기 토큰이 만료/무효 → 처음부터 다시
      this.clearPending();
      void this.router.navigate(['Login']);
    } else {
      resetInput();
    }
    return EMPTY;
  }

  // ── 대기 정보 ───────────────────────────────────

  private resolvePending(): IPendingTwoFactor | null {
    const state = this.router.currentNavigation()?.extras.state as Partial<IPendingTwoFactor> | undefined;

    if (state?.email && state?.twoFactorToken) {
      const value: IPendingTwoFactor = { email: state.email, twoFactorToken: state.twoFactorToken };
      sessionStorage.setItem(PENDING_KEY, JSON.stringify(value));
      return value;
    }

    // 새로고침: router state 는 사라지므로 sessionStorage 에서 복원
    try {
      const raw = sessionStorage.getItem(PENDING_KEY);
      const parsed = raw ? (JSON.parse(raw) as Partial<IPendingTwoFactor>) : null;
      return parsed?.email && parsed?.twoFactorToken
        ? { email: parsed.email, twoFactorToken: parsed.twoFactorToken }
        : null;
    } catch {
      return null;
    }
  }

  private clearPending(): void {
    sessionStorage.removeItem(PENDING_KEY);
  }

  private isValid(group: FormGroup): boolean {
    if (group.invalid) {
      group.markAllAsTouched();
      return false;
    }
    return true;
  }

  // ── 템플릿에서 사용하는 공개 API (기존과 동일) ───────────────
  hasError(controlName: string, error: string): boolean {
    const control = this.form.get(controlName);
    return !!(control && control.hasError(error) && (control.dirty || control.touched));
  }

  hasRecoveryError(controlName: string, error: string): boolean {
    const control = this.recoveryForm.get(controlName);
    return !!(control && control.hasError(error) && (control.dirty || control.touched));
  }

  toggleRecoveryMode() {
    this.isRecoveryMode.update((v) => !v);
    this.form.reset({ code: '', rememberMe: false });
    this.recoveryForm.reset({ recoveryCode: '' });
  }

  goBack() {
    sessionStorage.removeItem('2fa-email');
    this.router.navigate(['Login']);
  }

  onRecoverySubmit(event: Event) {
    event.preventDefault();
    this.submitRecovery$.next();
  }

  onSubmit(event: Event) {
    event.preventDefault();
    this.submit$.next();
  }
}
