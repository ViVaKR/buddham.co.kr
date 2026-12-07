import { inject, Service } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { ISectionRequest, ISegment, ISegmentPage, ISegmentRequest } from '../interfaces/i-pitaka';
import { IDataResponse, IResponse } from '@app/core/interfaces/api/i-response';
import { environment } from '@env/environment';
import { SKIP_ERROR_POPUP } from '@app/core/interceptors/http-error-interceptor';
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

  createSection(scriptureId: number, body: ISectionRequest) {
    return this.http.post<IResponse>(`${this.url}/${scriptureId}/Section`, body, this.quiet);
  }
}
