import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { AlertService } from '@app/core/services/ui/alert.service';
import { IEdition, ISection, ISegment } from '@app/pages/pitaka/interfaces/i-pitaka';
import { htmlLang, textClass } from '@app/pages/pitaka/pitaka-text';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';
import { firstValueFrom } from 'rxjs';

export type PasteMode = 'create' | 'fill';
type SplitMode = 'line' | 'blank';

/** 서버 제한과 같게 둔다 (SegmentService: MaxBulkLines, MaxSegmentChars) */
const MAX_LINES = 500;
const MAX_CHARS = 4000;

/**
 * 붙여넣어 한꺼번에 입력.
 *  - create: 줄마다 새 구절을 만든다 (원문·한역을 처음 넣을 때)
 *  - fill  : 이 판본의 글이 없는 구절을 순서대로 채운다 (번역을 얹을 때)
 */
@Component({
  imports: [],
  selector: 'pitaka-paste',
  styleUrl: './pitaka-paste.scss',
  templateUrl: './pitaka-paste.html',
})
export class PitakaPaste {

  private readonly service = inject(PitakaService);
  private readonly alerts = inject(AlertService);

  readonly scriptureId = input.required<number>();
  readonly editions = input.required<IEdition[]>();
  readonly sections = input.required<ISection[]>();

  /** 편찬실 목록 그대로 (순서 = 서버 정렬 순서) */
  readonly segments = input.required<ISegment[]>();

  readonly done = output<{ mode: PasteMode; count: number }>();
  readonly closed = output<void>();

  readonly mode = signal<PasteMode>('create');
  readonly split = signal<SplitMode>('line');
  readonly raw = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  private readonly editionId = signal<number | null>(null);

  /** null 이면 판본 종류에 따라 정한다 (원전은 꺼짐, 번역은 켜짐) */
  private readonly aiOverride = signal<boolean | null>(null);

  /** create: 품. fill: 범위 (null = 전체) */
  readonly sectionId = signal<number | null>(null);

  /** create: 이 구절 뒤에 넣는다 (null = 맨 끝) */
  readonly afterId = signal<number | null>(null);

  readonly edition = computed(() => this.editions().find((e) => e.id === this.editionId()) ?? this.editions()[0]);

  /**
   * AI 초역 표시. 판본 종류로 기본값을 정한다.
   *  - 원전(source)    : 항상 false (화면에서도 숨김)
   *  - 고전 번역(한역) : 기본 꺼짐
   *  - 현대 번역       : 기본 켜짐
   * 사용자가 바꾸면(aiOverride) 그 값을 따른다. 단, 원전은 바꿀 수 없다.
   */
  readonly isAiDraft = computed(() => {
    const kind = this.edition()?.kind;
    if (kind === 'source') return false;
    return this.aiOverride() ?? (kind === 'modernTranslation');
  });
  /** 방식이 글 모양과 어긋나 보일 때의 안내. 저장을 막지는 않는다 */
  readonly splitHint = computed<string | null>(() => {
    const text = this.raw().replace(/\r\n?/g, '\n').trim();
    if (!text) return null;
    const blocks = text
      .split(/\n[ \t]*\n/)
      .map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean))
      .filter((b) => b.length > 0);
    if (this.split() === 'line' && blocks.length > 1 && blocks.some((b) => b.length > 1))
      return '빈 줄로 나뉜 여러 줄 덩어리가 보입니다. 게송처럼 한 구절이 여러 줄이면 "빈 줄마다 구절"을 고르세요.';
    if (this.split() === 'blank' && blocks.length === 1 && blocks[0].length > 1)
      return '빈 줄이 없어 붙여넣은 전체가 구절 하나가 됩니다. 여러 구절이면 구절 사이에 빈 줄을 넣거나 "줄마다 구절"을 고르세요.';
    return null;
  });

  /** 붙여넣은 글 → 줄 목록. 줄 앞뒤 공백은 지우고 빈 줄은 건너뛴다 */
  readonly lines = computed<string[]>(() => {
    const text = this.raw().replace(/\r\n?/g, '\n');
    const clean = (block: string) => block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (this.split() === 'line') return clean(text);
    return text.split(/\n[ \t]*\n/).map((block) => clean(block).join('\n')).filter(Boolean);
  });

  /** fill 모드에서 채워질 구절들 (서버 규칙과 같다) */
  readonly targets = computed(() => {
    const editionId = this.edition()?.id;
    const section = this.sectionId();
    return this.segments().filter(
      (s) => (section === null || s.sectionId === section) && !s.texts.some((t) => t.editionId === editionId),
    );
  });

  /** 구절 번호는 목록의 번호와 같다 */
  private readonly numbers = computed(() => new Map(this.segments().map((s, i) => [s.id, i + 1])));
  readonly rows = computed(() => {
    const lines = this.lines();
    if (this.mode() === 'create') return lines.map((line) => ({ no: '새', ref: '', line }));

    const targets = this.targets();
    const numbers = this.numbers();
    return Array.from({ length: Math.max(lines.length, targets.length) }, (_, i) => {
      const target = targets[i];
      return {
        no: target ? String(numbers.get(target.id)) : '—',
        ref: target ? (target.texts[0]?.content ?? '(빈 구절)') : '',
        line: lines[i] ?? '',
      };
    });
  });

  /** 저장을 막는 이유. 없으면 null */
  readonly problem = computed<string | null>(() => {
    const lines = this.lines();
    if (lines.length === 0) return null;
    if (lines.length > MAX_LINES) return `한 번에 ${MAX_LINES}줄까지 넣을 수 있습니다. 나누어 붙여넣어 주세요.`;
    const long = lines.findIndex((l) => l.length > MAX_CHARS);
    if (long >= 0) return `${long + 1}번째 줄이 ${MAX_CHARS}자를 넘습니다.`;
    if (this.mode() === 'fill') {
      const slots = this.targets().length;
      if (slots === 0) return '이 판본의 글이 없는 구절이 없습니다.';
      if (slots !== lines.length) return `붙여넣은 ${lines.length}개 / 빈 구절 ${slots}개 — 개수가 달라 저장할 수 없습니다.`;
    }
    return null;
  });

  readonly canSubmit = computed(() => !this.busy() && this.lines().length > 0 && this.problem() === null);

  htmlLang = htmlLang;
  textClass = textClass;

  // ── 입력 처리 ─────────────────────────────────────────
  setMode(mode: PasteMode): void {
    this.mode.set(mode);
    this.sectionId.set(mode === 'create' ? (this.sections()[0]?.id ?? null) : null);
    this.afterId.set(null);
    this.error.set(null);
  }

  onEdition(event: Event): void {
    this.editionId.set(Number((event.target as HTMLSelectElement).value));
    this.aiOverride.set(null);
  }

  onSection(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.sectionId.set(value === '' ? null : Number(value));
  }

  /** 위치를 고르면 그 구절의 품을 따라간다 */
  onAfter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const id = value === '' ? null : Number(value);
    this.afterId.set(id);
    if (id !== null) this.sectionId.set(this.segments().find((s) => s.id === id)?.sectionId ?? null);
  }

  onAi(event: Event): void {
    this.aiOverride.set((event.target as HTMLInputElement).checked);
  }

  // ── 저장 / 닫기 ───────────────────────────────────────
  async submit(): Promise<void> {
    const edition = this.edition();
    if (!edition || !this.canSubmit()) return;

    const count = this.lines().length;
    const ok = await this.alerts.openConfirm(
      this.mode() === 'create'
        ? `「${edition.title}」 ${count}줄로 새 구절 ${count}개를 만듭니다. 계속할까요?`
        : `「${edition.title}」 ${count}줄을 글이 없는 구절 ${count}개에 순서대로 채웁니다. 계속할까요?`,
    );
    if (!ok) return;

    this.busy.set(true);
    this.error.set(null);
    try {
      const common = {
        editionId: edition.id,
        sectionId: this.sectionId(),
        isAiDraft: this.isAiDraft(),
        lines: this.lines(),
      };
      const res =
        this.mode() === 'create'
          ? await firstValueFrom(this.service.bulkCreate(this.scriptureId(), { ...common, afterSegmentId: this.afterId() }))
          : await firstValueFrom(this.service.bulkFill(this.scriptureId(), common));
      this.done.emit({ mode: this.mode(), count: res.content?.count ?? count });
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }

  async close(): Promise<void> {
    if (this.busy()) return;
    if (this.raw().trim() && !(await this.alerts.openConfirm('붙여넣은 내용을 버리고 닫을까요?'))) return;
    this.closed.emit();
  }

  private fail(error: unknown): void {
    const http = error instanceof HttpErrorResponse ? error : null;
    const server = typeof http?.error?.message === 'string' ? http.error.message : null;
    this.error.set(
      http?.status === 0 ? '네트워크 연결을 확인해 주세요.' :
        http?.status === 403 ? '편찬 권한이 없습니다.' :
          server ?? '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    );
  }
}
