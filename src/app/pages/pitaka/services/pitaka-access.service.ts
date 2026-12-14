import { computed, inject, Service } from '@angular/core';
import { UserStore } from '@app/core/services/auth/user.store';
import { ADMIN_ROLES, EDITOR_ROLES } from '@app/pages/pitaka/pitaka-roles';

@Service()
export class PitakaAccessService {
  private readonly userStore = inject(UserStore);

  /** 새 경전을 등록할 수 있는 편찬 자격자 */
  readonly isEditor = computed(() => this.userStore.hasAnyRole(EDITOR_ROLES));
  readonly isAdmin = computed(() => this.userStore.hasAnyRole(ADMIN_ROLES));

  /** 이 경전(등록자 ownerId)을 편찬·삭제할 수 있는가: 관리자 또는 등록한 본인 */
  canManage(ownerId: string | null | undefined): boolean {
    if (this.isAdmin()) return true;
    const me = this.userStore.userId();
    return this.isEditor() && !!me && !!ownerId && ownerId.toLowerCase() === String(me).toLowerCase();
  }
}
