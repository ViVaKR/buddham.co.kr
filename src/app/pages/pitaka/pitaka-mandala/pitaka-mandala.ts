import { Component } from '@angular/core';
import { TitleLayout } from '@app/layout/title-layout/title-layout';
import { BodyLayout } from '@app/layout/body-layout/body-layout';
import { Paths } from '@app/data/menu-data';
@Component({
  imports: [
    TitleLayout,
    BodyLayout
  ],
  selector: 'pitaka-mandala',
  styleUrl: './pitaka-mandala.scss',
  templateUrl: './pitaka-mandala.html',
})

export default class PitakaMandala {
  title = Paths.Pitaka.ko;
  color = Paths.Pitaka.color;
}
