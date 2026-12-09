import { HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { BaseCommandService } from '@app/core/services/base/base-command.service';
import { FormControlsOf } from '@app/core/services/form/generic-form.service';
import { IEditionForm, IEditionRequest, IScriptureForm, IScriptureRequest } from '@app/pages/pitaka/interfaces/i-pitaka';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';
import { firstValueFrom } from 'rxjs';

/** 빈 문자열은 서버에 null 로 보낸다 */
const orNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());

/**
 * 경전 등록·수정. 성공하면 경전 id, 실패하면 null.
 * HTTP 오류는 인터셉터가 이미 알렸으므로 여기서는 다시 알리지 않는다.
 */

@Service()
export class ScriptureCommandService extends BaseCommandService<IScriptureForm> {

  private readonly service = inject(PitakaService);


  // public override async execute(form: FormGroup<FormControlsOf<IScriptureForm>>, id?: number)
  //   : Promise<number | null> {
  public override async execute(form: FormGroup<FormControlsOf<IScriptureForm>>, id?: number): Promise<number | null> {
    if (this.loading()) return null;

    if (form.invalid) {
      form.markAllAsTouched();
      this.handleError('입력값을 확인해 주세요.', '입력 오류');
      return null;
    }

    const v = form.getRawValue();
    const body: IScriptureRequest = {
      basket: v.basket,
      title: v.title.trim(),
      titleOriginal: orNull(v.titleOriginal),
      attribution: orNull(v.attribution),
    }

    this.loading.set(true);
    this.loader.show();

    try {
      if (id) {
        const res = await firstValueFrom(this.service.updateScripture(id, body));
        if (!res.isSuccess) {
          this.handleError(res.message || '경전 수정 실패');
          return null;
        }
        this.handleSuccess(res.message || '경전 정보를 저장했습니다.');
        return id;
      }
      const res = await firstValueFrom(this.service.createScripture(body));
      const created = res.content;
      const newId = typeof created === 'number' ? created : created?.id;
      if (!res.isSuccess || !newId) {
        this.handleError(res.message || '경전 등록 실패');
        return null;
      }
      this.handleSuccess(res.message || '경전을 등록했습니다.');
      return newId;
    } catch (err: unknown) {
      if (!(err instanceof HttpErrorResponse))
        this.handleSystemError(err instanceof Error ? err.message : String(err));
      return null;
    } finally {
      this.loading.set(false);
      this.loader.hide();
    }
  }
}

/** 판본 등록·수정. 성공하면 true */
@Service()
export class EditionCommandService extends BaseCommandService<IEditionForm> {
  private readonly service = inject(PitakaService);
  public override async execute(
    form: FormGroup<FormControlsOf<IEditionForm>>,
    scriptureId: number,
    id?: number,
  ): Promise<boolean> {
    if (this.loading()) return false;
    if (form.invalid) {
      form.markAllAsTouched();
      this.handleError('입력값을 확인해 주세요.', '입력 오류');
      return false;
    }

    const v = form.getRawValue();
    const body: IEditionRequest = {
      language: v.language.trim(),
      kind: v.kind,
      title: v.title.trim(),
      contributor: orNull(v.contributor),
      source: orNull(v.source),
      license: orNull(v.license),
      baseEditionId: v.baseEditionId,
    };

    this.loading.set(true);
    this.loader.show();
    try {
      const res = id
        ? await firstValueFrom(this.service.updateEdition(scriptureId, id, body))
        : await firstValueFrom(this.service.createEdition(scriptureId, body));
      if (!res.isSuccess) { this.handleError(res.message || '판본 저장 실패'); return false; }
      this.handleSuccess(res.message || '판본을 저장했습니다.');
      return true;
    } catch (err: unknown) {
      if (!(err instanceof HttpErrorResponse)) this.handleSystemError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      this.loading.set(false);
      this.loader.hide();
    }
  }
}
