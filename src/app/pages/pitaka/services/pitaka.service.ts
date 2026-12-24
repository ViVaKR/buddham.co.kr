import { inject, Service } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { IBulkCreateRequest, IBulkFillRequest, IBulkResult, IEditionRequest, IScriptureRequest, ISectionRequest, ISegment, ISegmentPage, ISegmentRequest } from '../interfaces/i-pitaka';
import { IDataResponse, IResponse } from '@app/core/interfaces/api/i-response';
import { environment } from '@app/environments/environment';
import { SKIP_ERROR_POPUP } from '@app/core/interceptors/http-error-interceptor';
import { ISearchHit } from '../interfaces/i-search-hit';

@Service()
export class PitakaService {

  private readonly http = inject(HttpClient);

  readonly url = `${environment.api.main}/Pitaka`;

  /** 편찬실은 오류를 화면 안에서 직접 보여 주므로 인터셉터의 팝업을 끈다 */
  private readonly quiet = { context: new HttpContext().set(SKIP_ERROR_POPUP, true) }

  // ── LIST ─────────────────────────────────
  getSegments(scriptureId: number, after?: ISegmentPage) {
    let params = new HttpParams().set('take', 30);
    if (after?.nextSortOrder != null && after.nextId != null) {
      params = params.set('afterSortOrder', after.nextSortOrder).set('afterId', after.nextId);
    }
    return this.http.get<IDataResponse<ISegmentPage>>(`${this.url}/${scriptureId}/Segments`, { params });

  }

  // ── 편찬 (Admin / Monk / Editor) ─────────────────────────
  /** 수정용 최신본. Revision 이 들어 있으므로 캐시를 거치지 않는다 */
  getSegment(id: number) {
    return this.http.get<IDataResponse<ISegment>>(`${this.url}/Segment/${id}`, this.quiet);
  }

  /** 응답 content 가 새 구절의 id */
  createSegment(scriptureId: number, body: ISegmentRequest) {
    return this.http.post<IDataResponse<number>>(`${this.url}/${scriptureId}/Segment`, body, this.quiet);
  }

  updateSegment(id: number, body: ISegmentRequest) {
    return this.http.put<IResponse>(`${this.url}/Segment/${id}`, body, this.quiet);
  }

  deleteSegment(id: number) {
    return this.http.delete<IResponse>(`${this.url}/Segment/${id}`, this.quiet);
  }

  /** 모양 A: 한 판본의 줄들로 새 구절 여러 개를 만든다 */
  bulkCreate(scriptureId: number, body: IBulkCreateRequest) {
    return this.http.post<IDataResponse<IBulkResult>>(
      `${this.url}/${scriptureId}/Segments/Bulk`,
      body,
      this.quiet);
  }

  /** 모양 B: 이 판본의 글이 없는 구절을 순서대로 채운다 */
  bulkFill(scriptureId: number, body: IBulkFillRequest) {
    return this.http.put<IDataResponse<IBulkResult>>(
      `${this.url}/${scriptureId}/Segments/Fill`,
      body,
      this.quiet);
  }

  // ── 경전·판본 (폼 명령에서 쓴다: 오류 알림은 인터셉터에 맡긴다) ──
  /** 응답 content 는 새 경전의 id (또는 id 를 가진 객체) */
  createScripture(body: IScriptureRequest) {
    return this.http.post<IDataResponse<number | { id: number }>>(`${this.url}/Create`, body);
  }

  /** 소프트 삭제. 판본·품·구절이 남아 있으면 서버가 409 */
  deleteScripture(id: number) {
    return this.http.delete<IResponse>(`${this.url}/Delete/${id}`, this.quiet);
  }

  updateScripture(id: number, body: IScriptureRequest) {
    return this.http.put<IResponse>(`${this.url}/Update/${id}`, body);
  }

  createEdition(scriptureId: number, body: IEditionRequest) {
    return this.http.post<IResponse>(`${this.url}/${scriptureId}/Edition`, body);
  }

  updateEdition(scriptureId: number, id: number, body: IEditionRequest) {
    return this.http.put<IResponse>(`${this.url}/${scriptureId}/Edition/${id}`, body);
  }

  /** 글이나 번역본이 있으면 409. 메시지를 화면 안에서 보여 주려고 팝업을 끈다 */
  deleteEdition(id: number) {
    return this.http.delete<IResponse>(`${this.url}/Edition/${id}`, this.quiet);
  }
  createSection(scriptureId: number, body: ISectionRequest) {
    return this.http.post<IResponse>(
      `${this.url}/${scriptureId}/Section`,
      body,
      this.quiet);
  }
  /** 품 이름 수정 */
  updateSection(scriptureId: number, id: number, body: ISectionRequest) {
    return this.http.put<IResponse>(`${this.url}/${scriptureId}/Section/${id}`, body, this.quiet);
  }

  /** 소프트 삭제. 아래 품이나 구절이 남아 있으면 서버가 409 */
  deleteSection(id: number) {
    return this.http.delete<IResponse>(`${this.url}/Section/${id}`, this.quiet);
  }

  /** 본문 검색(의미+단어). 목록 화면 안에서 오류를 보여 주려고 팝업을 끈다 */
  search(keyword: string, take = 20) {
    const params = new HttpParams().set('keyword', keyword).set('take', take);
    return this.http.get<IDataResponse<ISearchHit[]>>(`${this.url}/Search`, { params, ...this.quiet });
  }
}
