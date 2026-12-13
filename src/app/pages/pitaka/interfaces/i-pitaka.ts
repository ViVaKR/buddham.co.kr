export type Basket = 'sutta' | 'vinaya' | 'abhidhamma';
export type EditionKind = 'source' | 'classicalTranslation' | 'modernTranslation';

export interface IScripture {
  id: number;
  basket: Basket;
  title: string;
  titleOriginal?: string | null;
  attribution?: string | null;
  userId: string;
  createdAt: string;
}

export interface ISection {
  id: number;
  parentId: number | null;
  kind: string;
  title: string;
  sortOrder: number;
}

export interface IEdition {
  id: number;
  language: string;
  kind: EditionKind;
  title: string;
  contributor?: string | null;
  source?: string | null;
  license?: string | null;
  baseEditionId?: number | null;
}

export interface IOutline {
  sections: ISection[];
  editions: IEdition[];
}

export interface IText {
  id: number;
  editionId: number;
  content: string;
  isAiDraft: boolean;
  revision: number;
}

export interface ISegment {
  id: number;
  scriptureId: number;
  sectionId: number | null;
  sortOrder: number;
  texts: IText[];
}

export interface ISegmentPage {
  items: ISegment[];
  nextSortOrder: number | null;
  nextId: number | null;
}

// ── 편찬(쓰기) 요청 ───────────────────────────────────────────
export type SectionKind = 'division' | 'chapter' | 'verse';

export interface ISectionRequest {
  parentId: number | null;
  kind: SectionKind;
  title: string;
  sortOrder: number;
}

export interface ITextRequest {
  editionId: number;
  content: string;
  isAiDraft: boolean;
  /** 수정이면 읽어 온 값, 새 글이면 null */
  revision: number | null;
}

export interface ISegmentRequest {
  sectionId: number | null;
  /** 새 구절을 넣을 위치(이 구절 뒤). 수정할 때는 무시된다 */
  afterSegmentId: number | null;
  texts: ITextRequest[];
}

// ── 붙여넣기(여러 구절 한꺼번에) ─────────────────────────────
/** 모양 A: 줄 하나 = 새 구절 하나 */
export interface IBulkCreateRequest {
  editionId: number;
  sectionId: number | null;
  /** 이 구절 뒤에 끼워 넣는다. null 이면 맨 끝 */
  afterSegmentId: number | null;
  isAiDraft: boolean;
  lines: string[];
}

/** 모양 B: 이 판본의 글이 없는 구절을 순서대로 채운다 */
export interface IBulkFillRequest {
  editionId: number;
  sectionId: number | null;
  isAiDraft: boolean;
  lines: string[];
}

export interface IBulkResult {
  count: number;
  segmentIds: number[];
}

// ── 경전·판본 등록/수정 ──────────────────────────────────────
/** 폼이 들고 있는 값 (빈 칸은 '' 로 둔다. 서버에 보낼 때 null 로 바꾼다) */
export interface IScriptureForm {
  basket: Basket;
  title: string;
  titleOriginal: string;
  attribution: string;
}

export interface IScriptureRequest {
  basket: Basket;
  title: string;
  titleOriginal: string | null;
  attribution: string | null;
}

export interface IEditionForm {
  title: string;
  language: string;
  kind: EditionKind;
  contributor: string;
  source: string;
  license: string;
  baseEditionId: number | null;
}

export interface IEditionRequest {
  language: string;
  kind: EditionKind;
  title: string;
  contributor: string | null;
  source: string | null;
  license: string | null;
  baseEditionId: number | null;
}

export const BASKET_OPTIONS: { value: Basket; label: string }[] = [
  { value: 'sutta', label: '경장 (Sutta)' },
  { value: 'vinaya', label: '율장 (Vinaya)' },
  { value: 'abhidhamma', label: '논장 (Abhidhamma)' },
];

export const EDITION_KIND_OPTIONS: { value: EditionKind; label: string }[] = [
  { value: 'source', label: '원전 (출처)' },
  { value: 'classicalTranslation', label: '고전 번역 (한역 등)' },
  { value: 'modernTranslation', label: '현대 번역' },
];

/** 판본 언어 후보 (BCP 47). 목록에 없으면 직접 입력한다 */
export const LANGUAGE_PRESETS: { code: string; label: string }[] = [
  { code: 'sa-Latn', label: '범어 (로마자)' },
  { code: 'sa-Deva', label: '범어 (데바나가리)' },
  { code: 'pi-Latn', label: '빠알리 (로마자)' },
  { code: 'lzh', label: '한문 (고전)' },
  { code: 'ko', label: '한국어' },
  { code: 'en', label: '영어' },
  { code: 'bo', label: '티베트어' },
  { code: 'ja', label: '일본어' },
  { code: 'zh-Hant', label: '중국어 (번체)' },
];
