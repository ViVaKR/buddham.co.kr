import { Component, input, numberAttribute } from '@angular/core';
import { MATERIAL_COMMON } from '@app/shared/imports/material-imports';
import { PitakaCreate } from '../pitaka-create/pitaka-create';
import { PitakaEditor } from '../pitaka-editor/pitaka-editor';

@Component({
  imports: [
    ...MATERIAL_COMMON,
    PitakaCreate,
    PitakaEditor
  ],
  selector: 'pitaka-karma',
  styleUrl: './pitaka-karma.scss',
  template: `
    @if (id() === undefined) {
      <pitaka-create />
    } @else {
      <pitaka-editor [id]="id()!" [open]="open()" />
    }
  `,
})
export default class PitakaKarma {
  /** 라우트의 :id. 없으면 undefined */
  readonly id = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined || value === null || value === '' ? undefined : numberAttribute(value)),
  });

  /** 주소의 ?open=editions */
  readonly open = input<string | undefined>(undefined);
}
