import { ISegment } from '@app/pages/pitaka/interfaces/i-pitaka';

/** 본문 검색 결과 한 건 (서버 SearchHit) */
export interface ISearchHit {
  scriptureTitle: string;
  score: number;
  segment: ISegment;
}
