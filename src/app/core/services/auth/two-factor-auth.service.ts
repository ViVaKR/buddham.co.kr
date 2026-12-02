import { HttpContext } from '@angular/common/http';
import { effect, inject, Injectable, Service, signal } from '@angular/core';
import { SKIP_ERROR_POPUP } from '@app/core/interceptors/http-error-interceptor';
import { IDataResponse, IResponse } from '@app/core/interfaces/api/i-response';
import { IAuthIdentity } from '@app/core/interfaces/api/identity/i-auth.identity';
import { ITwoFactorSetupIdentity } from '@app/core/interfaces/api/identity/i-two-factor-setup.identity';
import { ITwoFactorVerifyIdentity } from '@app/core/interfaces/api/identity/i-two-factor-verify.identity';
import { IRecoveryCodeLoginRequest } from '@app/core/interfaces/api/request/i-recovery-code-login.request';
import { ITwoFactorLoginRequest } from '@app/core/interfaces/api/request/i-two-factor-login.request';
import { AuthService } from '@app/core/services/auth/auth.service';
import { DeviceFingerprinterService } from '@app/core/services/auth/device-fingerprinter.service';
import { TokenStorage } from '@app/core/services/auth/token.storage';
import { BaseService } from '@app/core/services/base/base.service';
import { Observable, tap } from 'rxjs';

@Service()
export class TwoFactorAuthService extends BaseService {

  private readonly authService = inject(AuthService);
  private readonly tokenStorage = inject(TokenStorage);

  // ── 설정 (로그인 상태) ─────────────────────────────

  enable2Fa(): Observable<IDataResponse<ITwoFactorSetupIdentity>> {
    return this.http.post<IDataResponse<ITwoFactorSetupIdentity>>(
      `${this.apiUrl}/TwoFactorAuth/Enable2fa`,
      {},
    );
  }

  /** 활성화 확인. 서버가 SecurityStamp 를 바꾸므로 함께 내려주는 새 세션으로 교체한다. */
  verify2Fa(code: string): Observable<IDataResponse<ITwoFactorVerifyIdentity>> {
    return this.http
      .post<IDataResponse<ITwoFactorVerifyIdentity>>(`${this.apiUrl}/TwoFactorAuth/Verify2fa`, { code })
      .pipe(
        tap((res) => {
          if (res.isSuccess && res.content?.session) this.authService.applySession(res.content.session);
        }),
      );
  }

  /** 비활성화: 비밀번호 + 현재 코드로 재인증. 새 세션으로 교체한다. */
  disable2Fa(password: string, code: string): Observable<IDataResponse<IAuthIdentity>> {
    return this.http
      .post<IDataResponse<IAuthIdentity>>(`${this.apiUrl}/TwoFactorAuth/Disable2fa`, { password, code })
      .pipe(tap((res) => this.authService.finalizeLogin(res)));
  }

  // ── 로그인 (비밀번호 단계 통과 후, 대기 토큰으로 진행) ──────
  login2FA(
    email: string,
    twoFactorToken: string,
    code: string,
    rememberDevice: boolean,
  ): Observable<IDataResponse<IAuthIdentity>> {
    const payload: ITwoFactorLoginRequest = {
      twoFactorToken: twoFactorToken,
      code: code,
      rememberDevice: rememberDevice,
      deviceName: navigator.userAgent.slice(0, 200),
    };
    return this.http
      .post<IDataResponse<IAuthIdentity>>(
        `${this.apiUrl}/TwoFactorAuth/Login2fa`,
        payload,
        this.ownErrorHandling())
      .pipe(tap((res) => this.completeLogin(email, res)),);
  }

  /**
   * 복구 코드를 사용한 로그인
   */
  signInWithRecoveryCode(
    email: string,
    twoFactorToken: string,
    recoveryCode: string,
  ): Observable<IDataResponse<IAuthIdentity>> {

    // 하이픈/공백/대소문자 정규화는 서버가 담당한다
    const payload: IRecoveryCodeLoginRequest = {
      twoFactorToken: twoFactorToken,
      recoveryCode: recoveryCode.trim()
    }

    return this.http
      .post<IDataResponse<IAuthIdentity>>(
        `${this.apiUrl}/TwoFactorAuth/LoginRecoveryCode`,
        payload,
        this.ownErrorHandling())
      .pipe(tap((res) => this.completeLogin(email, res)));
  }

  /**
   * 이 두 호출의 실패(틀린 코드/잠김/세션 만료)는 2단계 화면이 직접 안내한다.
   * 전역 http-error-interceptor 의 팝업까지 뜨면 같은 메시지가 두 번 나온다.
   */
  private ownErrorHandling() {
    return { context: new HttpContext().set(SKIP_ERROR_POPUP, true) };
  }
  /**
   * 로그인 성공 처리는 여기 한 곳에서만 한다.
   * (이전에는 서비스와 컴포넌트가 둘 다 finalizeLogin 을 호출하고 알림도 이중으로 띄웠다)
   * 실패 알림은 호출한 컴포넌트가 담당한다.
   */
  private completeLogin(email: string, res: IDataResponse<IAuthIdentity>): void {
    if (!res.isSuccess || !res.content?.token) return;

    const trustedDeviceToken = res.content.trustedDeviceToken;
    if (trustedDeviceToken) this.tokenStorage.saveTrustedDeviceToken(email, trustedDeviceToken);

    this.authService.finalizeLogin(res);
  }
}
