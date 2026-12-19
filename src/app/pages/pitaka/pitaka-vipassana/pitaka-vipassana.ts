import { afterNextRender, Component, computed, effect, inject, Injector, input, numberAttribute, signal, untracked } from '@angular/core';

import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { IDataResponse } from '@app/core/interfaces/api/i-response';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';
import { httpResource } from '@angular/common/http';
import { IEdition, IOutline, IScripture, ISegment, ISegmentPage } from '@app/pages/pitaka/interfaces/i-pitaka';
import { UserStore } from '@app/core/services/auth/user.store';
import { EDITOR_ROLES } from '@app/pages/pitaka/pitaka-roles';
import { PitakaAccessService } from '@app/pages/pitaka/services/pitaka-access.service';

@Component({
  imports: [RouterLink],
  selector: 'pitaka-vipassana',
  styleUrl: './pitaka-vipassana.scss',
  templateUrl: './pitaka-vipassana.html',
})

export default class PitakaVipassana {
  private readonly service = inject(PitakaService);
  private readonly access = inject(PitakaAccessService);


  /** 라우트의 :id (withComponentInputBinding) */
  readonly id = input.required({ transform: numberAttribute });

  readonly scripture = httpResource<IDataResponse<IScripture>>(() => `${this.service.url}/Read/${this.id()}`);
  readonly outline = httpResource<IDataResponse<IOutline>>(() => `${this.service.url}/${this.id()}/Outline`);

  readonly segments = signal<ISegment[]>([]);
  readonly next = signal<ISegmentPage | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private readonly hidden = signal<ReadonlySet<number>>(new Set());
  private request = 0;
  private readonly injector = inject(Injector);
  /** 검색 결과에서 넘어온 ?segment= (없거나 숫자가 아니면 undefined) */
  readonly target = input<number | undefined, unknown>(undefined, {
    alias: 'segment',
    transform: (value: unknown) => {
      const n = Number(value);
      return value === null || value === undefined || value === '' || !Number.isFinite(n) ? undefined : n;
    },
  });

  /** 강조해서 보여 줄 구절 */
  readonly focusId = signal<number | null>(null);
  /** 찾던 구절이 이 경전에 없다 */
  readonly missing = signal(false);
  /** 관리자이거나 이 경전을 등록한 본인에게만 '편찬' 링크를 보인다 */
  readonly canEdit = computed(() => this.access.canManage(this.title()?.userId));

  readonly title = computed(() => (this.scripture.hasValue() ? this.scripture.value().content : undefined));
  readonly editions = computed(() => (this.outline.hasValue() ? this.outline.value().content?.editions ?? [] : []));
  private readonly sectionTitles = computed(
    () => new Map((this.outline.hasValue() ? this.outline.value().content?.sections ?? [] : []).map((s) => [s.id, s.title])),
  );

  /** 화면에 그릴 모양: 판본 순서(원문 → 한역 → 한글)대로 정렬하고 품 제목을 붙인다 */
  readonly rows = computed(() => {
    const visible = this.editions().filter((e) => !this.hidden().has(e.id));
    let previous: number | null = null;
    return this.segments().map((segment) => {
      const heading =
        segment.sectionId !== null && segment.sectionId !== previous
          ? this.sectionTitles().get(segment.sectionId)
          : undefined;
      previous = segment.sectionId;
      const texts = visible.flatMap((edition) => {
        const text = segment.texts.find((t) => t.editionId === edition.id);
        return text ? [{ edition, text }] : [];
      });
      return { id: segment.id, heading, texts };
    });
  });

  constructor() {
    effect(() => {
      this.id();
      untracked(() => {
        this.segments.set([]);
        this.next.set(null);
        this.hidden.set(new Set());
        this.focusId.set(null);
        this.missing.set(false);
        void this.start();
      });
    });
  }

  async load(): Promise<void> {
    const ticket = ++this.request;
    this.loading.set(true);
    this.failed.set(false);
    try {
      const res = await firstValueFrom(this.service.getSegments(this.id(), this.next() ?? undefined));
      if (ticket !== this.request) return; // 그 사이 다른 경전으로 이동
      const page = res.content;
      if (!res.isSuccess || !page) throw new Error(res.message);
      this.segments.update((list) => [...list, ...page.items]);
      this.next.set(page.nextId === null ? null : page);
    } catch {
      if (ticket === this.request) this.failed.set(true);
    } finally {
      if (ticket === this.request) this.loading.set(false);
    }
  }

  /** 첫 쪽을 읽고, 찾는 구절이 있으면 거기까지 이어서 읽는다 */
  private async start(): Promise<void> {
    await this.load();
    await this.seek();
  }
  /** 찾는 구절이 나올 때까지 다음 쪽을 읽는다. 최대 20쪽 */
  private async seek(): Promise<void> {
    const target = this.target();
    if (target === undefined) return;
    const scriptureId = this.id();

    for (let pages = 0; ; pages++) {
      if (this.id() !== scriptureId) return; // 그 사이 다른 경전으로 이동
      if (this.segments().some((s) => s.id === target)) {
        this.focusId.set(target);
        afterNextRender(
          () => document.getElementById('seg-' + target)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
          { injector: this.injector },
        );
        return;
      }
      if (!this.next() || this.failed() || pages >= 20) break;
      await this.load();
    }
    if (this.id() === scriptureId && !this.failed()) this.missing.set(true);
  }
  isShown(edition: IEdition): boolean {
    return !this.hidden().has(edition.id);
  }

  toggle(edition: IEdition): void {
    this.hidden.update((set) => {
      const copy = new Set(set);
      if (!copy.delete(edition.id)) copy.add(edition.id);
      return copy;
    });
  }

  /** 글꼴과 줄바꿈이 올바르게 적용되도록 하는 HTML lang 값 */
  htmlLang(language: string): string {
    return language === 'lzh' ? 'zh-Hant' : language;
  }

  textClass(language: string): string {
    if (language === 'lzh') return 'font-hanmun text-2xl leading-loose tracking-wide text-slate-800';
    if (language === 'ko') return 'font-sutra text-lg leading-loose break-keep text-slate-900';
    return 'font-sanskrit text-base leading-relaxed italic text-slate-600';
  }
}
