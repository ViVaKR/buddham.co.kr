import { IScripture } from './i-pitaka';

/** 목록 표에 올리는 한 줄. 서버 값에 화면용 글자(분류 이름)만 덧붙인다 */
export interface IScriptureRow extends IScripture {
  basketLabel: string;
}
