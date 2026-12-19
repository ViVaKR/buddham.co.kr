import { Component, computed, inject, signal } from '@angular/core';
import { Paths } from '@app/data/menu-data';
import { RouterLink } from '@angular/router';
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
import { PitakaAccessService } from '@app/pages/pitaka/services/pitaka-access.service';
import { ISearchHit } from '@app/pages/pitaka/interfaces/i-search-hit';
import { pitakaErrorText } from '@app/pages/pitaka/pitaka-error';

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
  private readonly access = inject(PitakaAccessService);

  readonly columns = PITAKA_COLUMNS;

  /** 편찬 자격자에게만 '새 경전' 을 보인다 */
  readonly canCreate = this.access.isEditor;

  readonly busy = signal(false);
  readonly message = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);
  // ── 제목 / 본문(의미 검색) ─────────────────
  readonly mode = signal<'title' | 'body'>('title');
  readonly keyword = signal('');
  readonly hits = signal<ISearchHit[]>([]);
  readonly searching = signal(false);
  /** 한 번이라도 검색했는지 (처음에 "없습니다"가 뜨지 않게) */
  readonly searched = signal(false);
  readonly searchError = signal<string | null>(null);
  readonly rows = computed<IScriptureRow[]>(() =>
    this.service.items().map((x) => ({ ...x, basketLabel: BASKET_LABELS[x.basket] })),
  );

  /** '편찬'·'삭제' 버튼: 관리자이거나 그 경전을 등록한 본인 */
  canManage(row: IScriptureRow): boolean {
    return this.access.canManage(row.userId);
  }

  async remove(row: IScriptureRow): Promise<void> {
    if (this.busy()) return;
    const ok = await this.alerts.openConfirm(
      `「${row.title}」 경전을 삭제할까요?\n(숨김 처리되며 기록은 보존됩니다)`,
    );
    if (!ok) return;

    this.busy.set(true);
    this.message.set(null);
    try {
      await firstValueFrom(this.pitaka.deleteScripture(row.id));
      this.message.set({ kind: 'ok', text: `「${row.title}」을(를) 삭제했습니다.` });
      this.service.reload();
    } catch (e) {
      this.message.set({ kind: 'error', text: pitakaErrorText(e) });
    } finally {
      this.busy.set(false);
    }
  }
  onKeyword(event: Event): void {
    this.keyword.set((event.target as HTMLInputElement).value);
  }

  /** 엔터나 버튼을 눌렀을 때만 찾는다 (글자마다 부르면 임베딩 비용이 든다) */
  async searchBody(): Promise<void> {
    const keyword = this.keyword().trim();
    if (keyword.length < 2 || this.searching()) return;
    this.searching.set(true);
    this.searchError.set(null);
    try {
      const res = await firstValueFrom(this.pitaka.search(keyword));
      this.hits.set(res.content ?? []);
      this.searched.set(true);
    } catch (e) {
      this.hits.set([]);
      this.searchError.set(pitakaErrorText(e));
    } finally {
      this.searching.set(false);
    }
  }
  constructor() {
    // 편찬실에서 돌아왔을 때 새로 만든·고친 경전이 보이도록 첫 쪽부터 다시 읽는다
    this.service.reload();
  }
}
