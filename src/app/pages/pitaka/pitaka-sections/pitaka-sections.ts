import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { AlertService } from '@app/core/services/ui/alert.service';
import { ISection } from '@app/pages/pitaka/interfaces/i-pitaka';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';

@Component({
  imports: [],
  selector: 'viv-pitaka-sections',
  styleUrl: './pitaka-sections.scss',
  templateUrl: './pitaka-sections.html',
})
export class PitakaSections {
  private readonly service = inject(PitakaService);
  private readonly alerts = inject(AlertService);

  readonly scriptureId = input.required<number>();
  readonly sections = input.required<ISection[]>();

  /** 이름이 바뀌었거나 품이 지워졌다: 부모가 목록을 다시 읽는다 */
  readonly changed = output<void>();
  readonly closed = output<void>();

  /** 편집 중인 품 번호와 입력 중인 이름 */
  readonly editingId = signal<number | null>(null);
  readonly draft = signal('');
  readonly busy = signal(false);
  readonly message = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);

  /** 화면에는 보이는 순서(SortOrder)대로 */
  readonly rows = computed(
    () => [...this.sections()]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
  );

  startEdit(s: ISection): void {
    this.editingId.set(s.id);
    this.draft.set(s.title);
    this.message.set(null);
  }

  cancel(): void {
    this.editingId.set(null);
  }

  onDraft(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  async saveName(s: ISection): Promise<void> {
    const title = this.draft().trim();
    if (!title || this.busy()) return;
    if (title === s.title) {
      this.cancel();
      return;
    }

    this.busy.set(true);
    this.message.set(null);
    try {

    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }

  private fail(error: unknown): void {
    const http = error instanceof HttpErrorResponse ? error : null;
    const server = typeof http?.error?.message === 'string' ? http.error.message : null;
    const text =
      http?.status === 0 ? '네트워크 연결을 확인해 주세요.' :
        http?.status === 403 ? '편찬 권한이 없습니다.' :
          http?.status === 409 ? (server ?? '이 품에 구절이 남아 있어 삭제할 수 없습니다. 구절을 다른 품으로 옮기거나 지운 뒤 다시 시도하세요.') :
            server ?? '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
    this.message.set({ kind: 'error', text });
  }
}
