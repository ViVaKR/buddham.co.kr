import { HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IDataResponse } from '@app/core/interfaces/api/i-response';
import { IAuthIdentity } from '@app/core/interfaces/api/identity/i-auth.identity';
import { SessionExpiredError, TokenService } from '@app/core/services/auth/token.service';
import { TokenStorage } from '@app/core/services/auth/token.storage';
import { UserService } from '@app/core/services/auth/user.service';
import { UserStore } from '@app/core/services/auth/user.store';
import { BaseService } from '@app/core/services/base/base.service';
import { IUserInfoView } from '@app/pages/user-info/interfaces/i-user-info';
import { lastValueFrom, Observable, timeout } from 'rxjs';

/**
 * 앱 시작 시 세션 복구 결과
 * - anonymous  : 저장된 토큰이 없다 (처음부터 비로그인)
 * - restored   : 로그인 상태 복구 완료
 * - expired    : 서버가 세션을 확정적으로 거부했다 → 정리(로그아웃) 필요
 * - unavailable: 네트워크/서버 일시 오류 → 토큰은 유지, 새로고침으로 재시도 가능
 */
export type SessionRestoreResult = 'anonymous' | 'restored' | 'expired' | 'unavailable';

@Service()
export class AuthService extends BaseService {
  private readonly userService = inject(UserService);
  private readonly userStore = inject(UserStore);
  private readonly tokenStorage = inject(TokenStorage);
  private readonly tokenService = inject(TokenService);

  constructor() {
    super();
    // 리프레시가 확정적으로 거부되면(토큰은 TokenService 가 이미 지움) 스토어도 같이 정리
    this.tokenService.sessionExpired$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.clearSession());
  }

  /**
   * 새로고침/앱 시작 시 로그인 상태 복구. app.config 의 provideAppInitializer 가 호출한다.
   * 일시적인 네트워크/서버 오류로는 로그아웃시키지 않는 것이 핵심이다.
   */
  async restoreSession(): Promise<SessionRestoreResult> {
    try {
      if (!this.tokenStorage.getAccessToken()) return 'anonymous';

      // 1) 액세스 토큰이 만료됐으면 먼저 갱신 (인터셉터와 같은 single-flight 게이트)
      try {
        await lastValueFrom(this.tokenService.ensureFreshToken());
      } catch (err) {
        if (err instanceof SessionExpiredError) {
          this.clearSession();
          return 'expired';
        }
        return 'unavailable';
      }

      // 2) 내 정보 로드 (성공하면 UserStore 까지 채워진다)
      try {
        await lastValueFrom(this.userService.fetchCurrentUser().pipe(timeout(10_000)));
        return 'restored';
      } catch (err) {
        const unauthorized =
          err instanceof SessionExpiredError ||
          (err instanceof HttpErrorResponse && (err.status === 401 || err.status === 403));

        if (unauthorized) {
          this.clearSession();
          return 'expired';
        }
        return 'unavailable'; // TimeoutError, status 0, 5xx
      }
    } finally {
      this.userStore.setInitialized();
    }
  }

  /** (기존 호환) 현재 사용자 로드 */
  loadCurrentUser(): Observable<IUserInfoView | undefined | null> {
    return this.userService.getUserDetail();
  }

  /** 모든 로그인 성공(토큰 수령) 시의 공통로직 */
  public finalizeLogin(res: IDataResponse<IAuthIdentity>): void {
    if (res.isSuccess && res.content) this.applySession(res.content);
  }

  /**
   * 토큰 저장 + 유저 정보 로드.
   * 로그인뿐 아니라 2FA 설정 변경 후 재발급된 세션에도 사용한다. (여러 번 호출해도 안전)
   */
  public applySession(identity: IAuthIdentity): void {
    if (!identity.token) return;

    this.tokenStorage.saveAccessToken(identity.token);
    if (identity.refreshToken)
      this.tokenStorage.saveRefreshToken(identity.refreshToken);

    // 성공 시 UserStore 는 fetchCurrentUser 가 채운다. 실패하면 "로그인됨"으로 만들지 않는다.
    this.userService.getUserDetail().subscribe();
  }

  /** 로그아웃/세션 만료 시 클라이언트 상태 일괄 정리 */
  public clearSession(): void {
    this.userStore.clear();
    this.tokenStorage.clear();
  }
}
