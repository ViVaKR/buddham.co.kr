import { inject, Service } from '@angular/core';
import { UserStore } from '@app/core/services/auth/user.store';
import { IUserInfoView } from '@app/pages/user-info/interfaces/i-user-info';

/**
 * 기존 코드와의 호환용 얇은 래퍼.
 * 로그인 상태의 유일한 원천은 UserStore 이며, 이전처럼 두 곳이 따로 움직이지 않는다.
 * (예전에는 유저 조회가 실패해도 isLoggedIn 이 true 가 될 수 있었다)
 */
@Service()
export class AuthStore {
  private readonly userStore = inject(UserStore);

  public readonly isLoggedIn = this.userStore.isLoggedIn;
  public readonly currentUser = this.userStore.user;

  /**  로그인 유저 업데이트 */
  public updateCurrentUser = (user: IUserInfoView) => this.userStore.updateUser(user);

  /** 로그인 유저 설정 (user 가 null 이면 로그인 상태로 만들지 않는다) */
  public setLogin(user: IUserInfoView | null) {
    if (user) this.userStore.setUser(user);
  }

  public clear() {
    this.userStore.clear();
  }
}
