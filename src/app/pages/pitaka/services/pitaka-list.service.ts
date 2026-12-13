import { Service } from '@angular/core';
import { BaseCursorPagedService } from '@app/core/services/base/base-cursor-paged.service';
import { IScripture, IScriptureRequest } from '@app/pages/pitaka/interfaces/i-pitaka';

@Service()
export class PitakaListService extends BaseCursorPagedService<IScripture, IScriptureRequest> {
  protected override controller = 'Pitaka';
}
