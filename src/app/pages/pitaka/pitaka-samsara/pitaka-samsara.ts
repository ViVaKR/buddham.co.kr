import { Component, computed, inject, signal } from '@angular/core';
import { Paths } from '@app/data/menu-data';
import { RouterLink } from '@angular/router';
import { UserStore } from '@app/core/services/auth/user.store';
import { ADMIN_ROLES, EDITOR_ROLES } from '@app/pages/pitaka/pitaka-roles';
import { PitakaListService } from '@app/pages/pitaka/services/pitaka-list.service';
import { IScriptureRow } from '@app/pages/pitaka/interfaces/i-scripture-row';
import { PITAKA_COLUMNS } from '@app/layout/table-columns/pitaka.columns';
import { BASKET_LABELS } from '@app/pages/pitaka/pitaka-basket';
import { MATERIAL_COMMON } from '@app/shared/imports/material-imports';
import { TitleLayout } from '@app/layout/title-layout/title-layout';
import { BodyLayout } from '@app/layout/body-layout/body-layout';
import { CursorAccordionTable } from '@app/layout/cursor-accordion-table/cursor-accordion-table';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';
import { AlertService } from '@app/core/services/ui/alert.service';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
@Component({
  imports: [
    CursorAccordionTable,
    TitleLayout,
    BodyLayout,
    RouterLink,
    ...MATERIAL_COMMON,
  ],
  selector: 'pitaka-samsara',
  styleUrl: './pitaka-samsara.scss',
  templateUrl: './pitaka-samsara.html',
  providers: [DatePipe, CurrencyPipe]
})
export default class PitakaSamsara {

  readonly title = Paths.Pitaka.ko;
  readonly color = Paths.Pitaka.color;
  readonly detailUrl = `${Paths.Pitaka.url}/vipassana`;

  readonly service = inject(PitakaListService);
  private readonly pitaka = inject(PitakaService);
  private readonly alerts = inject(AlertService);
  private readonly userStore = inject(UserStore);

  readonly columns = PITAKA_COLUMNS;

  /** 편찬 자격자에게만 '편찬' 버튼과 '새 경전' 을 보인다 */
  readonly canEdit = computed(() => this.userStore.hasAnyRole(EDITOR_ROLES));

  private readonly isAdmin = computed(() => this.userStore.hasAnyRole(ADMIN_ROLES));

  readonly busy = signal(false);
  readonly message = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);

  readonly rows = computed<IScriptureRow[]>(() =>
    this.service.items().map((x) => ({ ...x, basketLabel: BASKET_LABELS[x.basket] })),
  );

  /** 관리자이거나, 편찬 자격이 있는 입력자 본인. 실제 권한은 서버가 다시 확인한다 */
  canDelete(row: IScriptureRow): boolean {
    if (this.isAdmin()) return true;
    const me = this.userStore.userId();
    return this.canEdit() && row.userId?.toLowerCase() === String(me).toLowerCase();
  }

  async remove(row: IScriptureRow): Promise<void> {
    if (this.busy()) return;
    const ok = await this.alerts.openConfirm(
      `「${row.title}」 경전을 삭제할까요?\n(숨김 처리되며 기록은 보존됩니다)`,);
    if (!ok) return;

    this.busy.set(true);
    this.message.set(null);
    try {
      await firstValueFrom(this.pitaka.deleteScripture(row.id));
      this.message.set({ kind: 'ok', text: `「${row.title}」을(를) 삭제했습니다.` });
      this.service.reload();
    } catch (e) {
      const http = e instanceof HttpErrorResponse ? e : null;
      const server = typeof http?.error?.message === 'string' ? http.error.message : null;
      this.message.set({
        kind: 'error',
        text:
          http?.status === 0 ? '네트워크 연결을 확인해 주세요' :
            http?.status === 403 ? '삭제 권한이 없습니다. (등록한 분이나 관리자만 지울 수 있습니다.)' :
              server ?? '삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      });
    } finally {
      this.busy.set(false);
    }
  }

  constructor() {
    // 편찬실에서 돌아왔을 때 새로 만든·고친 경전이 보이도록 첫 쪽부터 다시 읽는다
    this.service.reload();
  }
}
