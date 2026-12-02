import { HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { IDataResponse } from '@app/core/interfaces/api/i-response';
import { IRefreshTokenRequest } from '@app/core/interfaces/api/request/i-refresh-token.request';
import { TokenStorage } from '@app/core/services/auth/token.storage';
import { BaseService } from '@app/core/services/base/base.service';
import {
  catchError, defer, EMPTY, finalize, map, Observable,
  of, shareReplay, Subject, tap, throwError
} from 'rxjs';

/**
 * 세션이 "확정적으로" 끝났음을 뜻한다.
 * - 서버가 리프레시를 거부(400/401)했거나, 갱신에 쓸 토큰이 아예 없는 경우
 * 네트워크 끊김/서버 5xx 같은 일시 오류는 이 오류가 아니라 HttpErrorResponse 그대로 전달된다.
 * (일시 오류에서 로그아웃시키지 않기 위한 구분)
 */
export class SessionExpiredError extends Error {
  constructor(message = '세션 만료: 다시 로그인해 주세요.') {
    super(message);
    this.name = "SessionExpiredError";
  }
}

@Service()
export class TokenService extends BaseService {

  private readonly tokenStorage = inject(TokenStorage);

  /** 진행 중인 갱신 요청 (성공/실패 모두 대기자에게 전달된다) */
  private inflight$: Observable<string> | null = null;
  /**
   * 세션이 확정적으로 만료되었을 때 발행. (토큰은 이미 지워진 상태)
   * AuthService 가 구독하여 스토어를 정리한다.
   */
  readonly sessionExpired$ = new Subject<void>();

  /**
   * 항상 "신선한" access token 을 보장해서 반환.
   * 살아있으면 즉시 반환, 만료됐으면 갱신(이미 진행 중이면 합류).
   * 앱 시작 복구 · SSE 등 인터셉터 밖의 경로가 사용한다.
   */
  ensureFreshToken(): Observable<string> {
    const current = this.tokenStorage.getAccessToken();
    if (current && !this.tokenStorage.isAccessTokenExpired()) {
      return of(current);
    }
    return this.refreshSingleFlight();
  }

  /**
 * 요청이 401 을 받았을 때 인터셉터가 호출한다.
 * 그 요청이 보냈던 토큰과 현재 저장된 토큰이 다르면 다른 요청이 이미 갱신을 끝낸 것이므로,
 * 다시 갱신하지 않고 새 토큰을 돌려준다. (회전식 리프레시 토큰의 불필요한 2차 갱신 방지)
 */
  forceRefresh(staleAccessToken?: string): Observable<string> {
    const current = this.tokenStorage.getAccessToken();
    if (current && staleAccessToken && current !== staleAccessToken) {
      return of(current);
    }
    return this.refreshSingleFlight();
  }

  /** 인터셉터와 ensureFreshToken 이 같은 게이트를 공유한다 (갱신 요청은 동시에 단 하나) */
  private refreshSingleFlight(): Observable<string> {
    this.inflight$ ??= defer(() => this.requestRefresh()).pipe(
      map((res) => {
        const token = res.isSuccess ? res.content?.token : null;
        if (!token) throw new SessionExpiredError();
        return token;

      }),
      finalize(() => (this.inflight$ = null)),
      shareReplay({ bufferSize: 1, refCount: false })
    );
    return this.inflight$;
  }

  /** 오류를 구분해서 전달한다: 확정 거부 = SessionExpiredError, 그 외 = HttpErrorResponse 그대로 */
  private requestRefresh(): Observable<IDataResponse<IRefreshTokenRequest>> {
    const accessToken = this.tokenStorage.getAccessToken();
    const refreshToken = this.tokenStorage.getRefreshToken();

    if (!accessToken || !refreshToken) {
      return throwError(() => new SessionExpiredError('로그인이 필요합니다.'));
    }

    return this.http.post<IDataResponse<IRefreshTokenRequest>>(`${this.apiUrl}/Auth/RefreshToken`, {
      accessToken,
      refreshToken
    })
      .pipe(
        tap((res) => {
          if (res.isSuccess && res.content) {
            this.tokenStorage.saveAccessToken(res.content.token!);
            this.tokenStorage.saveRefreshToken(res.content.refreshToken!);
          }
        }),
        catchError((err: HttpErrorResponse) => {
          console.error('[TokenService] 토큰갱신 실패:', err.status, err.message);

          if (err.status === 400 || err.status === 401) {
            this.tokenStorage.clear();
            this.sessionExpired$.next();
            return throwError(() => new SessionExpiredError());
          }

          return throwError(() => err); // 네트워크(0) / 5xx: 토큰은 그대로 둔다.

        })
      )
  }

  /** (기존 호환) 실패 시 null, 저장된 토큰이 없으면 EMPTY */
  refreshToken(): Observable<IDataResponse<IRefreshTokenRequest> | null> {
    if (!this.tokenStorage.getAccessToken() || !this.tokenStorage.getRefreshToken())
      return EMPTY;
    return this.requestRefresh().pipe(catchError(() => of(null)));
  }
}
