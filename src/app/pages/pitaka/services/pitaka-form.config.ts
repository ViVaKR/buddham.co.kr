import { Validators } from '@angular/forms';
import { IFormConfig } from '@app/core/interfaces/form/i-form.config';
import {
  IEdition,
  IEditionForm,
  IScripture,
  IScriptureForm
} from '@app/pages/pitaka/interfaces/i-pitaka';

/** 서버·DB 와 같은 한도 (PitakaConfigurations) */
export const LIMITS = {
  title: 500,
  attribution: 200,
  language: 35,
  person: 300,
  source: 2000
} as const;

/** 값 앞뒤 공백만 있는 입력을 막는다 */
const notBlank = (c: { value: unknown }) =>
  typeof c.value === 'string' && c.value.length > 0 && c.value.trim().length === 0
    ? { noWhitespace: true }
    : null;

export function createScriptureConfig(data: IScripture | null): IFormConfig<IScriptureForm> {
  return {
    fields: {
      basket: {
        defaultValue: data?.basket ?? 'sutta',
        validators: [Validators.required]
      },
      title: {
        defaultValue: data?.title ?? '',
        validators: [Validators.required, Validators.maxLength(LIMITS.title), notBlank],
      },
      titleOriginal: {
        defaultValue: data?.titleOriginal ?? '',
        validators: [Validators.maxLength(LIMITS.title)]
      },
      attribution: {
        defaultValue: data?.attribution ?? '',
        validators: [Validators.maxLength(LIMITS.attribution)]
      },
    }
  }
}

export function createEditionConfig(data: IEdition | null): IFormConfig<IEditionForm> {
  return {
    fields: {
      title: {
        defaultValue: data?.title ?? '',
        validators: [Validators.required, Validators.maxLength(LIMITS.title), notBlank],
      },
      language: {
        defaultValue: data?.language ?? '',
        validators: [Validators.required, Validators.maxLength(LIMITS.language), notBlank],
      },
      kind: {
        defaultValue: data?.kind ?? 'source', validators: [Validators.required]
      },
      contributor: {
        defaultValue: data?.contributor ?? '', validators: [Validators.maxLength(LIMITS.person)]
      },
      source: {
        defaultValue: data?.source ?? '', validators: [Validators.maxLength(LIMITS.source)]
      },
      license: {
        defaultValue: data?.license ?? '', validators: [Validators.maxLength(LIMITS.person)]
      },
      baseEditionId: {
        defaultValue: data?.baseEditionId ?? null
      },
    },
  };
}
