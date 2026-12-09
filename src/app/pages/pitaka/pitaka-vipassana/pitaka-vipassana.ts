import { Component, computed, effect, inject, input, numberAttribute, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { IDataResponse } from '@app/core/interfaces/api/i-response';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';
import { httpResource } from '@angular/common/http';
import { IEdition, IOutline, IScripture, ISegment, ISegmentPage } from '@app/pages/pitaka/interfaces/i-pitaka';
import { Paths } from '@app/data/menu-data';
import { BodyLayout } from '@app/layout/body-layout/body-layout';
import { TitleLayout } from '@app/layout/title-layout/title-layout';
import { UserStore } from '@app/core/services/auth/user.store';
import { EDITOR_ROLES } from '@app/pages/pitaka/pitaka-roles';
@Component({
  imports: [
    RouterLink,
    BodyLayout,
    TitleLayout
  ],
  selector: 'pitaka-vipassana',
  styleUrl: './pitaka-vipassana.scss',
  templateUrl: './pitaka-vipassana.html',
})
export default class PitakaVipassana {

  readonly heading = Paths.Pitaka.ko;
  readonly color = Paths.Pitaka.color;

  private readonly service = inject(PitakaService);
  private readonly userStore = inject(UserStore);

  /** 편찬 자격자에게만 '편찬' 링크를 보인다 */
  readonly canEdit = computed(() => this.userStore.hasAnyRole(EDITOR_ROLES));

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

  readonly title = computed(() =>
    this.scripture.hasValue() ? this.scripture.value().content : undefined
  );

  readonly editions = computed(() =>
    this.outline.hasValue() ? this.outline.value().content?.editions ?? [] : []
  );

  private readonly sectionTitles = computed(
    () => new Map((this.outline.hasValue() ? this.outline.value().content?.sections
      ?? [] : []).map((s) => [s.id, s.title])),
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
      return { id: segment.id, heading, texts }
    });

  });

  constructor() {
    effect(() => {
      this.id();
      untracked(() => {
        this.segments.set([]);
        this.next.set(null);
        this.hidden.set(new Set());
        void this.load();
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
