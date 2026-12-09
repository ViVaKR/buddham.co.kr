//  경전, 계율, 논장
export type Basket = 'sutta' | 'vinaya' | 'abhidhamma'; // (삼장) 경, 율, 론
export type EditionKind = 'source' | 'classicalTranslation' | 'modernTranslation';

// 경전 (금강반야바라밀경(경장))
// 책 한권, 제목, 원제, 바구니, 출처 표기를 가짐
export interface IScripture {
  id: number;
  basket: Basket;
  title: string;
  titleOriginal?: string | null;
  attribution?: string | null;
  createdAt: string;
}

// 품, 분 (법회인유분)
// 목차 한 칸. 구절을 묶는 제목이고, sortOrder 로 순서를 정함
// 상위 품(parentId) 과 종류(kind) 포함
export interface ISection {
  id: number;
  parentId: number | null;
  kind: string;
  title: string;
  sortOrder: number;
}

// 판본 (범어 / 한역 / 한글)
// 같은 경전의 한 가지 버전.
// 언어, 번역자, 출처, 라이선스를 가지고
// EditionKind 로 출처/고전번역/현대번역을 구분 함
// baseEditionId 는 "무엇을 번역한 것인지" 를 가르킴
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

// 개요 : 목차 묶음 응답 (품1개 + 판본 3개)
// 그 경전의 품 목록과 판본 목록을 한 번에 표현
// 구절은 많아서 따로 받음
export interface IOutline {
  sections: ISection[];
  editions: IEdition[];
}

// 글 (1번 구절의 한글 문장)
// 어떤 구절의 한 판본 글
// 본문, AI 초역 여부 (isAiDraft)
// revision (수정횟수, 충돌 감지용)을 가짐
export interface IText {
  id: number;
  editionId: number;
  content: string;
  isAiDraft: boolean;
  revision: number;
}

// 구절 (1번 구절)
// 판본과 무관한 자리 하나
// 범어, 한역, 한글 문장은 같은 구절의 서로 다른 글
// 이 설계의 핵심 (정렬 단위) 이고 sortOrder 로 위리를 정함
export interface ISegment {
  id: number;
  scriptureId: number;
  sectionId: number | null;
  sortOrder: number;
  texts: IText[];
}

// 구절 쪽 (30구정씩)
// 구절을 나눠 받는 한 쪽
// 항목들 (items)과 다음 쪽 위치 (nextSortOrder, nextId)가 들어 있음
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
  /** 새 구절을 넣을 위히(이 구절 뒤). 수정할 때는 무시됨  */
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
