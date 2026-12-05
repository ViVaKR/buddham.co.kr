import { Component } from '@angular/core';
import { TitleLayout } from '@app/layout/title-layout/title-layout';
import { BodyLayout } from '@app/layout/body-layout/body-layout';
import { Paths } from '@app/data/menu-data';
import { BaseFormDirective } from '@app/core/directives/base-form.directive';

@Component({
  imports: [TitleLayout, BodyLayout],
  selector: 'pitaka-karma',
  styleUrl: './pitaka-karma.scss',
  templateUrl: './pitaka-karma.html',
})
export default class PitakaKarma extends BaseFormDirective {

  title = Paths.Pitaka.ko;
  color = Paths.Pitaka.color;

  override onSubmit(event: MouseEvent): Promise<void> {
    throw new Error('Method not implemented.');
  }
}
