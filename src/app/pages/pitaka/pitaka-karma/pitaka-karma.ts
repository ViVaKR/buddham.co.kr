import {
  Component, computed, effect, HostListener,
  inject, input, numberAttribute, signal, untracked
} from '@angular/core';
import { TitleLayout } from '@app/layout/title-layout/title-layout';
import { BodyLayout } from '@app/layout/body-layout/body-layout';
import { Paths } from '@app/data/menu-data';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';
import { AlertService } from '@app/core/services/ui/alert.service';
import { LoaderService } from '@app/core/services/ui/loader.service';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { IDataResponse } from '@app/core/interfaces/api/i-response';
import { IEdition, IOutline, IScripture, ISegment, ISegmentPage, ITextRequest } from '@app/pages/pitaka/interfaces/i-pitaka';
import { IDraft } from '@app/pages/pitaka/interfaces/i-draft';
import { htmlLang, textClass } from '@app/pages/pitaka/pitaka-text';
import { firstValueFrom } from 'rxjs';
import { MATERIAL_COMMON } from '@app/shared/imports/material-imports';
import { PasteMode, PitakaPaste } from '@app/pages/pitaka/pitaka-paste/pitaka-paste';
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
