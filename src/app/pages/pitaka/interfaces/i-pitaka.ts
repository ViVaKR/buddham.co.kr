export type Basket = 'sutta' | 'vinaya' | 'abhidhamma';
export type EditionKind = 'source' | 'classicalTranslation' | 'modernTranslation';

export interface IScripture {
  id: number;
  basket: Basket;
  title: string;
  titleOriginal?: string | null;
  attribution?: string | null;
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

export interface IPitakaBase {
  // TODO: 필드를 채워넣으십시오! 🙏
}

export interface IPitakaView extends IPitakaBase {
  id: number;
  // TODO: 필드를 채워넣으십시오! 🙏
}
export interface IPitakaPayload extends IPitakaBase {
  id?: number;
  // TODO: 필드를 채워넣으십시오! 🙏
}
