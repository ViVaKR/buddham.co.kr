import { inject, Service } from '@angular/core';
import { IDataResponse, IResponse } from '@app/core/interfaces/api/i-response';
import { TokenStorage } from '@app/core/services/auth/token.storage';
import { UserStore } from '@app/core/services/auth/user.store';
import { BaseService } from '@app/core/services/base/base.service';
import { catchError, finalize, map, Observable, of, shareReplay, tap } from 'rxjs';
import { IChangePasswordRequest, IUpdateFullNameRequest, IUpdatePsedonymRequest } from '@interfaces/api/request/i-auth.request';
import { HttpParams } from '@angular/common/http';
import { IUserInfoView } from '@app/pages/user-info/interfaces/i-user-info';
import { SessionExpiredError } from '@app/core/services/auth/token.service';

@Service()
export class UserService extends BaseService {
  private readonly userStore = inject(UserStore);
  private readonly tokenStorage = inject(TokenStorage);
  private currentUserRequest$: Observable<IUserInfoView> | null = null;

  /**
   * 내 정보 조회 (오류를 그대로 전달).
   * 앱 시작 시 "로그인이 정말 끝났는지(401)" 와 "일시적 장애(네트워크/5xx)" 를 구분해야 해서 분리했다.
   * 동시에 여러 곳에서 호출해도 요청은 하나이며, 성공하면 UserStore 까지 채운다.
   */
  fetchCurrentUser(): Observable<IUserInfoView> {
    this.currentUserRequest$ ??= this.http
      .get<IDataResponse<IUserInfoView>>(`${this.apiUrl}/User/ReadInfo`)
      .pipe(
        map((res) => {
          if (!res.content) throw new SessionExpiredError('회원 정보를 찾을 수 없습니다.');
          return res.content;
        }),
        tap((user) => this.userStore.setUser(user)),
        finalize(() => (this.currentUserRequest$ = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.currentUserRequest$;
  }

  /**
   * 내 정보 조회 (기존 호환: 실패하면 null).
   * 오류 팝업은 http-error-interceptor 가 이미 표시하므로 여기서 또 띄우지 않는다.
   */
  getUserDetail(): Observable<IUserInfoView | undefined | null> {
    if (!this.tokenStorage.getAccessToken) return of(null);
    return this.fetchCurrentUser().pipe(catchError(() => of(null)));
  }

  updateMyInfo(user: IUserInfoView): Observable<any> {
    return this.http
      .put(`${this.apiUrl}/User/Update/${user.id}`, user)
      .pipe(tap(() => this.userStore.updateUser(user)));
  }

  getUserList(): Observable<IDataResponse<IUserInfoView[]>> {
    return this.http.get<IDataResponse<IUserInfoView[]>>(`${this.apiUrl}/Auth/Users`);
  }

  getUserById(userId: string): Observable<IDataResponse<IUserInfoView>> {
    return this.http.get<IDataResponse<IUserInfoView>>(`${this.apiUrl}/Auth/Users/${userId}`);
  }

  /** 이메일 중복 체크 */
  checkEmail(data: string): Observable<boolean> {
    return this.http.post<boolean>(`${this.apiUrl}/Auth/CheckEmail`, { email: data });
  }

  /** 필명 중복 체크 */
  checkPseudonym(data: string): Observable<boolean> {
    return this.http.post<boolean>(`${this.apiUrl}/Auth/CheckPseudonym`, { pseudonym: data });
  }

  /** 비밀번호 변경 (회원용) */
  changePassword(data: Omit<IChangePasswordRequest, 'newPasswordConfirm'>)
    : Observable<IDataResponse<boolean>> {

    return this.http.put<IResponse>(`${this.apiUrl}/Auth/ChangePassword`, data);
  }

  /** 필명 수정 (회원용) */
  updatePseudonym(id: string, data: IUpdatePsedonymRequest): Observable<boolean> {
    return this.http.put<boolean>(`${this.apiUrl}/Auth/UpdatePseudonymAuth/${id}`, data);
  }

  /** 법명/불명 수정 (회원용) */
  updateFullName(id: string, data: IUpdateFullNameRequest): Observable<boolean> {
    return this.http.put<boolean>(`${this.apiUrl}/Auth/UpdateFullNameAuth/${id}`, data);
  }

  /** 회원 탈퇴 처리 */
  withdraw(password: string): Observable<IResponse> {
    const queryParams = new HttpParams().set('password', password);
    return this.http.delete<IResponse>(`${this.apiUrl}/Auth/Withdraw`, { params: queryParams });
  }
}
