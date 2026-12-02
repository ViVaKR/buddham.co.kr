import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { SignOutService } from '@app/core/services/auth/sign-out.service';
import { SessionExpiredError, TokenService } from '@app/core/services/auth/token.service';
import { TokenStorage } from '@app/core/services/auth/token.storage';
import { catchError, switchMap, throwError, } from 'rxjs';

/**
 * 자격 증명을 "주고받는" 엔드포인트.
 * - 액세스 토큰을 붙이지 않는다.
 * - 401 이 와도 토큰 갱신을 시도하지 않는다. (잘못된 코드/만료된 2FA 대기 토큰의 401 은 화면이 직접 처리)
 */
const CREDENTIAL_PATHS = [
  '/Auth/SignIn',
  '/Auth/RefreshToken',
  '/TwoFactorAuth/Login2fa',
  '/TwoFactorAuth/LoginRecoveryCode',
];

/** JWT 를 보내도 되는 호스트 (그 외 외부 API 에는 절대 붙이지 않는다). 개발용 API 호스트가 다르면 추가 */
const TRUSTED_HOSTS = ['buddham.co.kr', 'api.buddham.co.kr', 'localhost', '127.0.0.1'];

const isCredentialRequest = (url: string): boolean => CREDENTIAL_PATHS.some((p) => url.includes(p));

function isOwnApi(url: string): boolean {
  try {
    const host = new URL(url, location.origin).hostname;
    return TRUSTED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

function withBearer<T>(req: HttpRequest<T>, token: string): HttpRequest<T> {
  const clean = token.trim().replace(/[\r\n]/g, '');
  return req.clone({ setHeaders: { Authorization: `Bearer ${clean}` } });
}

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {

  if (isCredentialRequest(req.url) || !isOwnApi(req.url)) return next(req);

  const tokenStorage = inject(TokenStorage);
  const accessToken = tokenStorage.getAccessToken();
  if (!accessToken) return next(req); // 비로그인 요청

  const tokenService = inject(TokenService);
  const signOutService = inject(SignOutService);

  return next(withBearer(req, accessToken)).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401) {
        return throwError(() => err);
      }
      // 갱신은 TokenService 의 단일 경로(single-flight)로만 한다.
      // - 동시에 여러 요청이 401 을 받아도 refresh 호출은 1번
      // - 다른 요청이 이미 새 토큰을 받아 둔 경우엔 갱신 없이 그 토큰으로 재시도만 한다
      return tokenService.forceRefresh(accessToken).pipe(
        catchError((refreshErr: unknown) => {
          if (refreshErr instanceof SessionExpiredError) {
            // 서버가 리프레시를 확정적으로 거부 → 로그아웃. 원래의 401 을 그대로 전달한다.
            // (http-error-interceptor 는 401 을 조용히 통과시킨다)
            signOutService.clearAll();
            return throwError(() => err);
          }
          // 네트워크 끊김/서버 5xx: 세션은 유지하고 그 오류를 전달한다 (원래 401 로 바꿔치면 호출자가 "로그아웃"으로 오해)
          return throwError(() => refreshErr);
        }),
        // 재시도에서 난 오류는 위 catchError 를 거치지 않는다 → 불필요한 로그아웃/무한 재시도 없음
        switchMap((newToken) => next(withBearer(req, newToken))),
      );
    }),
  );
};
