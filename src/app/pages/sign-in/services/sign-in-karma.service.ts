import { inject, Injectable, Service } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ISignInRequest } from '@app/core/interfaces/api/request/i-auth.request';
import { ISignInModel } from '@app/core/interfaces/api/request/i-sign-in.request';
import { BaseCommandService } from '@app/core/services/base/base-command.service';
import { FormControlsOf } from '@app/core/services/form/generic-form.service';
import { Paths } from '@app/data/menu-data';
import { SignInService } from '@app/pages/sign-in/services/sign-in.service';
import { firstValueFrom } from 'rxjs';

@Service()
export class SignInKarmaService extends BaseCommandService {
  private readonly service = inject(SignInService);
  public override async execute(
    form: FormGroup<FormControlsOf<ISignInModel>>
  ): Promise<any> {

    if (this.loading() || form.invalid) {
      form.markAllAsTouched();
      return;
    }
    const rawFormValue = form.getRawValue();
    const { ...signInPayload } = rawFormValue;
    const payload: Omit<ISignInRequest, 'trustedDeviceToken'> = signInPayload;

    this.loading.set(true);
    this.loader.show();

    try {
      const res = await firstValueFrom(this.service.signIn(payload));
      if (res.isSuccess) {
        const is2FA = res.content?.requiresTwoFactor || (res as any).requiresTwoFactor;

        if (is2FA) {
          // 서버가 비밀번호 단계 통과를 증명하는 5분짜리 대기 토큰을 내려준다.
          // 이 토큰 없이는 2단계 화면이 아무 것도 할 수 없다.
          const twoFactorToken = res.content?.twoFactorToken;
          if (!twoFactorToken) {
            this.handleError('2단계 인증을 시작할 수 없습니다. 다시 시도해 주세요.', "2Fa 실패");
            return;
          }
          this.navigator.withState([Paths.TwoFactorVerify.url], {
            email: payload.email,
            twoFactorToken,
          });
        } else {
          this.handleNavigate(
            [Paths.Home.url],
            `${res.meta.pseudonym}님 환영합니다.`,
            '로그인 완료',
          );
        }
      } else {
        this.handleError(res.message, "로그인 실패");
      }
    } catch {
      // HTTP 오류 팝업은 http-error-interceptor 가 이미 표시했다. (처리되지 않은 Promise 거부 방지)
    } finally {
      this.loading.set(false);
      this.loader.hide();
    }
  }
}
