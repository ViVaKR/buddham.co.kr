import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, computed, effect, HostListener, inject, input, numberAttribute, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IDataResponse } from '@app/core/interfaces/api/i-response';
import { AlertService } from '@app/core/services/ui/alert.service';
import { LoaderService } from '@app/core/services/ui/loader.service';
import { Paths } from '@app/data/menu-data';
import { BodyLayout } from '@app/layout/body-layout/body-layout';
import { TitleLayout } from '@app/layout/title-layout/title-layout';
import { IDraft } from '@app/pages/pitaka/interfaces/i-draft';
import { IEdition, IOutline, IScripture, ISegment, ISegmentPage, ITextRequest } from '@app/pages/pitaka/interfaces/i-pitaka';
import { PitakaEditions } from '@app/pages/pitaka/pitaka-editions/pitaka-editions';
import { pitakaErrorText } from '@app/pages/pitaka/pitaka-error';
import { PasteMode, PitakaPaste } from '@app/pages/pitaka/pitaka-paste/pitaka-paste';
import { PitakaScriptureForm } from '@app/pages/pitaka/pitaka-scripture-form/pitaka-scripture-form';
import { htmlLang, textClass } from '@app/pages/pitaka/pitaka-text';
import { PitakaAccessService } from '@app/pages/pitaka/services/pitaka-access.service';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';
import { firstValueFrom } from 'rxjs';
import { PitakaSections } from '@app/pages/pitaka/pitaka-sections/pitaka-sections';

type Panel = 'paste' | 'info' | 'editions' | 'sections';

@Component({
  imports: [
    RouterLink,
    BodyLayout, TitleLayout,
    PitakaPaste,
    PitakaScriptureForm,
    PitakaEditions,
    PitakaSections,
  ],
  selector: 'pitaka-editor',
  styleUrl: './pitaka-editor.scss',
  templateUrl: './pitaka-editor.html',
})
export class PitakaEditor {
  private readonly service = inject(PitakaService);
  private readonly access = inject(PitakaAccessService);
  private readonly alerts = inject(AlertService);
  private readonly loader = inject(LoaderService);

  readonly heading = Paths.Pitaka.ko;
  readonly color = Paths.Pitaka.color;

  /** 라우트의 :id = 경전 번호 */
  readonly id = input.required({ transform: numberAttribute });

  /** 주소의 ?open=editions 처럼 처음에 열어 둘 패널 (새 경전을 만든 직후에 쓴다) */
  readonly startPanel = input<string | undefined>(undefined, { alias: 'open' });

  readonly scripture = httpResource<IDataResponse<IScripture>>(() => `${this.service.url}/Read/${this.id()}`);
  readonly outline = httpResource<IDataResponse<IOutline>>(() => `${this.service.url}/${this.id()}/Outline`);

  /** 경전을 읽어 온 뒤에야 판단한다. 남의 경전이면 편찬실을 열지 않는다 */
  readonly allowed = computed(() => !this.scripture.hasValue() || this.access.canManage(this.scripture.value().content?.userId));

  /** 경전 정보 패널에 넘길 값 */
  readonly info = computed<IScripture | null>(() => (this.scripture.hasValue() ? (this.scripture.value().content ?? null) : null));

  readonly sections = computed(() => (this.outline.hasValue() ? (this.outline.value().content?.sections ?? []) : []));
  readonly editions = computed<IEdition[]>(() => (this.outline.hasValue() ? (this.outline.value().content?.editions ?? []) : []));

  // ── 목록 ──────────────────────────────────────────────
  readonly segments = signal<ISegment[]>([]);
  readonly listFailed = signal(false);
  private ticket = 0;

  readonly listRows = computed(() => {
    const titles = new Map(this.sections().map((s) => [s.id, s.title]));
    let previous: number | null | undefined;
    return this.segments().map((segment, index) => {
      const heading = segment.sectionId !== previous && segment.sectionId !== null ? titles.get(segment.sectionId) : undefined;
      previous = segment.sectionId;
      const ko = segment.texts.find((t) => this.editions().find((e) => e.id === t.editionId)?.language === 'ko');
      const preview = (ko ?? segment.texts[0])?.content ?? '(빈 구절)';
      return { segment, no: index + 1, heading, preview };
    });
  });

  // ── 열려 있는 구절 ────────────────────────────────────
  readonly mode = signal<'none' | 'edit' | 'new'>('none');
  /** 서버 최신본. 새 구절이면 null */
  readonly base = signal<ISegment | null>(null);
  /** 새 구절을 끼워 넣을 위치 (이 구절 뒤) */
  readonly afterId = signal<number | null>(null);
  readonly sectionId = signal<number | null>(null);
  readonly drafts = signal<Record<number, IDraft>>({});

  readonly busy = signal(false);
  readonly message = signal<IMessage | null>(null);

  /** 패널이 열려 있으면 오른쪽 편집 영역 대신 보인다 */
  readonly panel = signal<Panel | null>(null);

  /** 서버에 보낼 변경분 */
  readonly changes = computed<ITextRequest[]>(() => {
    const base = this.base();
    const out: ITextRequest[] = [];
    for (const edition of this.editions()) {
      const draft = this.drafts()[edition.id];
      if (!draft) continue;
      const content = draft.content.trim();
      const text = base?.texts.find((t) => t.editionId === edition.id);
      if (!text) {
        if (content) out.push({ editionId: edition.id, content, isAiDraft: draft.isAiDraft, revision: null });
      } else if (content !== text.content || draft.isAiDraft !== text.isAiDraft) {
        out.push({ editionId: edition.id, content, isAiDraft: draft.isAiDraft, revision: text.revision });
      }
    }
    return out;
  });

  readonly dirty = computed(() => {
    if (this.mode() === 'none') return false;
    const base = this.base();
    return this.changes().length > 0 || (base !== null && base.sectionId !== this.sectionId());
  });

  constructor() {
    effect(() => {
      this.id();
      untracked(() => {
        this.mode.set('none');
        this.base.set(null);
        this.panel.set(this.startPanel() === 'editions' ? 'editions' : null);
        void this.loadAll();
      });
    });
  }

  @HostListener('window:beforeunload', ['$event'])
  protected warnOnLeave(event: BeforeUnloadEvent): void {
    if (this.dirty()) event.preventDefault();
  }

  // ── 화면 도우미 ───────────────────────────────────────
  draft(editionId: number): IDraft {
    return this.drafts()[editionId] ?? { content: '', isAiDraft: false };
  }
  htmlLang = htmlLang;
  textClass = textClass;

  onInput(editionId: number, event: Event): void {
    const content = (event.target as HTMLTextAreaElement).value;
    this.drafts.update((d) => ({ ...d, [editionId]: { ...this.draft(editionId), content } }));
  }

  onAiChange(editionId: number, event: Event): void {
    const isAiDraft = (event.target as HTMLInputElement).checked;
    this.drafts.update((d) => ({ ...d, [editionId]: { ...this.draft(editionId), isAiDraft } }));
  }

  onSection(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.sectionId.set(value === '' ? null : Number(value));
  }

  // ── 목록 불러오기 ─────────────────────────────────────
  private async loadAll(): Promise<void> {
    const ticket = ++this.ticket;
    this.listFailed.set(false);
    this.segments.set([]);
    this.loader.show();
    try {
      const all: ISegment[] = [];
      let after: ISegmentPage | undefined;
      while (true) {
        const res = await firstValueFrom(this.service.getSegments(this.id(), after));
        const page = res.content;
        if (!page) break;
        all.push(...page.items);
        if (page.nextId === null) break;
        after = page;
      }
      if (ticket === this.ticket) this.segments.set(all);
    } catch {
      if (ticket === this.ticket) this.listFailed.set(true);
    } finally {
      this.loader.hide();
    }
  }

  // ── 구절 열기 / 새 구절 ───────────────────────────────
  private async canLeave(): Promise<boolean> {
    return !this.dirty() || (await this.alerts.openConfirm('저장하지 않은 내용이 있습니다. 버리고 이동할까요?'));
  }

  async open(segment: ISegment): Promise<void> {
    if (this.busy() || !(await this.canLeave())) return;
    await this.openFresh(segment.id);
  }

  /** 목록은 캐시에서 올 수 있으므로, 열 때마다 최신본(Revision 포함)을 다시 읽는다 */
  private async openFresh(id: number): Promise<void> {
    this.busy.set(true);
    try {
      const fresh = (await firstValueFrom(this.service.getSegment(id))).content;
      if (!fresh) throw new Error('empty');
      this.replaceInList(fresh);
      this.show(fresh);
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }

  async startNew(afterId: number | null = null, sectionId?: number | null): Promise<void> {
    if (this.busy() || !(await this.canLeave())) return;
    const last = this.segments().at(-1);
    const anchor = afterId ?? this.base()?.id ?? last?.id ?? null;
    const anchorSection = this.segments().find((s) => s.id === anchor)?.sectionId;
    this.panel.set(null);
    this.mode.set('new');
    this.base.set(null);
    this.afterId.set(anchor);
    this.sectionId.set(sectionId ?? anchorSection ?? this.sections()[0]?.id ?? null);
    this.drafts.set(this.blankDrafts());
    this.message.set(null);
  }

  private blankDrafts(): Record<number, IDraft> {
    return Object.fromEntries(this.editions().map((e) => [e.id, { content: '', isAiDraft: false }]));
  }

  private show(segment: ISegment): void {
    this.panel.set(null);
    this.mode.set('edit');
    this.base.set(segment);
    this.afterId.set(null);
    this.sectionId.set(segment.sectionId);
    this.drafts.set({
      ...this.blankDrafts(),
      ...Object.fromEntries(segment.texts.map((t) => [t.editionId, { content: t.content, isAiDraft: t.isAiDraft }])),
    });
    this.message.set(null);
  }

  private replaceInList(segment: ISegment, afterId: number | null = null): void {
    this.segments.update((list) => {
      const index = list.findIndex((s) => s.id === segment.id);
      if (index >= 0) return list.map((s) => (s.id === segment.id ? segment : s));
      const at = afterId === null ? list.length : list.findIndex((s) => s.id === afterId) + 1;
      return [...list.slice(0, at), segment, ...list.slice(at)];
    });
  }

  // ── 저장 ──────────────────────────────────────────────
  async save(goNext: boolean): Promise<void> {
    if (this.busy() || this.mode() === 'none') return;

    if (!this.dirty()) {
      if (goNext) await this.moveNext();
      return;
    }

    const texts = this.changes();
    if (texts.some((t) => !t.content)) {
      this.message.set({ kind: 'error', text: '글을 비울 수는 없습니다. 지우려면 구절 삭제를 쓰세요.' });
      return;
    }
    if (this.mode() === 'new' && texts.length === 0) {
      this.message.set({ kind: 'error', text: '한 판본 이상 글을 써 주세요.' });
      return;
    }

    this.busy.set(true);
    this.message.set(null);
    try {
      const base = this.base();
      const request = { sectionId: this.sectionId(), afterSegmentId: base ? null : this.afterId(), texts };
      let id: number;
      if (base) {
        await firstValueFrom(this.service.updateSegment(base.id, request));
        id = base.id;
      } else {
        const created = await firstValueFrom(this.service.createSegment(this.id(), request));
        if (created.content == null) throw new Error('empty');
        id = created.content;
      }

      const fresh = (await firstValueFrom(this.service.getSegment(id))).content;
      if (!fresh) throw new Error('empty');
      this.replaceInList(fresh, base ? null : this.afterId());
      this.show(fresh);
      this.message.set({ kind: 'ok', text: '저장했습니다.' });
    } catch (e) {
      this.fail(e);
      return;
    } finally {
      this.busy.set(false);
    }

    if (goNext) await this.moveNext();
  }

  /** 같은 품의 다음 구절. 그 품의 끝이면 바로 뒤에 새 구절을 연다 */
  private async moveNext(): Promise<void> {
    const current = this.base();
    if (!current) return;
    const list = this.segments();
    const next = list[list.findIndex((s) => s.id === current.id) + 1];
    if (next && next.sectionId === current.sectionId) await this.openFresh(next.id);
    else await this.startNew(current.id, current.sectionId);
  }

  /** 충돌 뒤에 서버 최신본으로 되돌린다 (내 입력은 사라진다) */
  async reload(): Promise<void> {
    const base = this.base();
    if (base) await this.openFresh(base.id);
  }

  // ── 삭제 ──────────────────────────────────────────────
  async remove(): Promise<void> {
    const base = this.base();
    if (!base || this.busy()) return;
    if (!(await this.alerts.openConfirm('이 구절을 삭제할까요? 모든 판본의 글이 함께 지워집니다.'))) return;

    this.busy.set(true);
    try {
      await firstValueFrom(this.service.deleteSegment(base.id));
      this.segments.update((list) => list.filter((s) => s.id !== base.id));
      this.mode.set('none');
      this.base.set(null);
      this.drafts.set({});
      this.message.set({ kind: 'ok', text: '삭제했습니다.' });
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }

  // ── 패널 (붙여넣기 · 경전 정보 · 판본) ─────────────────
  async openPanel(panel: Panel): Promise<void> {
    if (this.busy() || !(await this.canLeave())) return;
    this.mode.set('none');
    this.base.set(null);
    this.drafts.set({});
    this.message.set(null);
    this.panel.set(panel);
  }

  /** 경전 정보를 저장했다: 제목 등을 화면에 반영한다 */
  onInfoSaved(): void {
    this.panel.set(null);
    this.scripture.reload();
  }

  /** 판본이 바뀌었다: 입력칸 목록을 다시 읽는다 (패널은 열어 둔다) */
  onEditionsChanged(): void {
    this.outline.reload();
  }

  /** 품 이름이 바뀌었거나 지워졌다: 품 목록을 다시 읽는다 (패널은 열어 둔다) */
  onSectionsChanged(): void {
    this.outline.reload();
  }

  /** 저장이 끝나면 패널을 닫고 목록을 서버 최신본으로 다시 읽는다 */
  async onPasted(result: { mode: PasteMode; count: number }): Promise<void> {
    this.panel.set(null);
    await this.loadAll();
    this.message.set({
      kind: 'ok',
      text: result.mode === 'create' ? `새 구절 ${result.count}개를 만들었습니다.` : `구절 ${result.count}개를 채웠습니다.`,
    });
  }

  // ── 품 추가 ───────────────────────────────────────────
  readonly newSection = signal('');

  async addSection(): Promise<void> {
    const title = this.newSection().trim();
    if (!title || this.busy()) return;
    this.busy.set(true);
    try {
      const sortOrder = Math.max(0, ...this.sections().map((s) => s.sortOrder)) + 1000;
      await firstValueFrom(this.service.createSection(this.id(), { parentId: null, kind: 'division', title, sortOrder }));
      this.newSection.set('');
      this.outline.reload();
      this.message.set({ kind: 'ok', text: `품 "${title}"을(를) 만들었습니다.` });
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }

  private fail(error: unknown): void {
    const conflict = error instanceof HttpErrorResponse && error.status === 409;
    this.message.set({ kind: conflict ? 'conflict' : 'error', text: pitakaErrorText(error) });
  }
}
