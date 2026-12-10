import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { AlertService } from '@app/core/services/ui/alert.service';
import { EDITION_KIND_OPTIONS, IEdition } from '@app/pages/pitaka/interfaces/i-pitaka';
import { PitakaEditionForm } from '@app/pages/pitaka/pitaka-edition-form/pitaka-edition-form';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';
import { firstValueFrom } from 'rxjs';

@Component({
  imports: [PitakaEditionForm],
  selector: 'pitaka-editions',
  styleUrl: './pitaka-editions.scss',
  templateUrl: './pitaka-editions.html',
})
export class PitakaEditions {
  private readonly service = inject(PitakaService);
  private readonly alerts = inject(AlertService);

  readonly scriptureId = input.required<number>();
  readonly editions = input.required<IEdition[]>();

  /** 추가·수정·삭제가 끝났다 (부모가 목록을 다시 읽는다) */
  readonly changed = output<void>();
  readonly closed = output<void>();

  /** null: 목록만 / 'new': 추가 폼 / 판본: 그 판본 수정 폼 */
  readonly editing = signal<IEdition | 'new' | null>(null);
  readonly busy = signal(false);
  readonly message = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);

  /** 폼에 넘길 값. 'new' 는 null 로 바꾼다 */
  readonly formEdition = computed(() => {
    const e = this.editing();
    return e === 'new' ? null : e;
  });

  private readonly kindLabels = new Map<string, string>(EDITION_KIND_OPTIONS.map((k) => [k.value, k.label]));
  kindLabel(kind: string): string {
    return this.kindLabels.get(kind) ?? kind;
  }

  baseTitle(edition: IEdition): string | null {
    return this.editions().find((e) => e.id === edition.baseEditionId)?.title ?? null;
  }

  onSaved(): void {
    this.editing.set(null);
    this.message.set(null);
    this.changed.emit();
  }

  async remove(edition: IEdition): Promise<void> {
    if (this.busy()) return;
    if (!(await this.alerts.openConfirm(`「${edition.title}」 판본을 삭제할까요?`))) return;

    this.busy.set(true);
    this.message.set(null);
    try {
      await firstValueFrom(this.service.deleteEdition(edition.id));
      this.message.set({ kind: 'ok', text: `「${edition.title}」을(를) 삭제했습니다.` });
      this.changed.emit();
    } catch (e) {
      const http = e instanceof HttpErrorResponse ? e : null;
      const server = typeof http?.error?.message === 'string' ? http.error.message : null;
      this.message.set({
        kind: 'error',
        text:
          http?.status === 0 ? '네트워크 연결을 확인해 주세요.' :
            http?.status === 403 ? '삭제 권한이 없습니다. (등록한 분이나 관리자만 지울 수 있습니다)' :
              server ?? '삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      });
    } finally {
      this.busy.set(false);
    }
  }

}
