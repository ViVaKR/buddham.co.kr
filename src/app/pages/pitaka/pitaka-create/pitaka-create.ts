import { Component } from '@angular/core';
import { BaseNavigatorService } from '@app/core/services/base/base-navigator.service';
import { Paths } from '@app/data/menu-data';
import { BodyLayout } from '@app/layout/body-layout/body-layout';
import { TitleLayout } from '@app/layout/title-layout/title-layout';
import { PitakaScriptureForm } from '@app/pages/pitaka/pitaka-scripture-form/pitaka-scripture-form';

@Component({
  imports: [
    BodyLayout,
    TitleLayout,
    PitakaScriptureForm
  ],
  selector: 'pitaka-create',
  styleUrl: './pitaka-create.scss',
  templateUrl: './pitaka-create.html',
})
export class PitakaCreate extends BaseNavigatorService {
  readonly heading = Paths.Pitaka.ko;
  readonly color = Paths.Pitaka.color;

  onSaved(id: number): void {
    this.byUrl(`/Pitaka/karma/${id}?open=editions`);
  }

  onClosed(): void {
    this.to(['/Pitaka/samsara']);
  }
}
