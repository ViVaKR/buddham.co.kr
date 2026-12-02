import { inject, Service } from '@angular/core';
import { IDataResponse } from '@app/core/interfaces/api/i-response';
import { IAuthIdentity } from '@app/core/interfaces/api/identity/i-auth.identity';
import { ISignInRequest } from '@app/core/interfaces/api/request/i-auth.request';
import { AuthService } from '@app/core/services/auth/auth.service';
import { TokenStorage } from '@app/core/services/auth/token.storage';
import { BaseService } from '@app/core/services/base/base.service';
import { Observable, tap } from 'rxjs';

@Service()
export class SignInService extends BaseService {
  private readonly authservice = inject(AuthService)
  private readonly tokenStorage = inject(TokenStorage);

  signIn(data: Omit<ISignInRequest, 'trustedDeviceToken'>)
    : Observable<IDataResponse<IAuthIdentity>> {

    // 이 브라우저가 "신뢰 기기"로 등록돼 있다면 서버가 발급해 준 토큰을 함께 보낸다.
    // (예전의 브라우저 fingerprint 는 위조/추측이 가능하고 브라우저 업데이트마다 바뀌어 폐기)
    const payload: ISignInRequest = {
      ...data,
      trustedDeviceToken: this.tokenStorage.getTrustedDeviceToken(data.email) ?? undefined,
    };

    return this.http.post<IDataResponse<IAuthIdentity>>(`${this.apiUrl}/Auth/SignIn`, payload)
      .pipe(
        tap((res) => {
          // 2FA 가 필요하면 토큰이 없다. 2단계 화면이 마무리한다.
          if (res.isSuccess && !res.content?.requiresTwoFactor && res.content?.token) {
            this.authservice.finalizeLogin(res);
          }
        }),
      );
  }
}
