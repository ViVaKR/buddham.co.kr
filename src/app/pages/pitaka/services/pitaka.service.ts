import { Service } from '@angular/core';
import { HttpParams, httpResource } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { IPitakaPayload, IPitakaView, ISegmentPage } from '../interfaces/i-pitaka';
import { IDataResponse, IResponse } from '@app/core/interfaces/api/i-response';
import { BaseService } from '@app/core/services/base/base.service';

@Service()
export class PitakaService extends BaseService {
  readonly url = `${this.apiUrl}/Pitaka`;

  // ── LIST ─────────────────────────────────
  getSegments(scriptureId: number, after?: ISegmentPage) {
    let params = new HttpParams().set('take', 30);
    if (after?.nextSortOrder != null && after.nextId != null) {
      params = params.set('afterSortOrder', after.nextSortOrder).set('afterId', after.nextId);
    }
    return this.http.get<IDataResponse<ISegmentPage>>(`${this.url}/${scriptureId}/Segments`, { params });
  }

  // ── READ ─────────────────────────────────
  // list = httpResource<IPitakaView[]>(() => `${this.apiUrl}`);

  // ── CREATE / UPDATE ──────────────────────
  // async upsert(payload: IPitakaPayload, id?: number): Promise<IResponse> {
  //   const res = id
  //     ? await firstValueFrom(this.http.put<IResponse>(`${this.apiUrl}/Update/${id}`, payload))
  //     : await firstValueFrom(this.http.post<IResponse>(`${this.apiUrl}/Create`, payload));
  //   if (res.isSuccess) this.list.reload();
  //   return res;
  // }

  // ── DELETE ───────────────────────────────
  // async delete(id: number): Promise<IResponse> {
  //   const res = await firstValueFrom(
  //     this.http.delete<IResponse>(`${this.apiUrl}/Delete/${id}`)
  //   );
  //   if (res.isSuccess) this.list.reload();
  //   return res;
  // }
}
