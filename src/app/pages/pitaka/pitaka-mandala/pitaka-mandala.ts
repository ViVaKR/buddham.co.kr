import { Component } from '@angular/core';
import { Paths } from '@app/data/menu-data';
import PitakaSamsara from '../pitaka-samsara/pitaka-samsara';
@Component({
  imports: [
    PitakaSamsara
  ],
  selector: 'pitaka-mandala',
  styleUrl: './pitaka-mandala.scss',
  templateUrl: './pitaka-mandala.html',
})

export default class PitakaMandala {
  title = Paths.Pitaka.ko;
  color = Paths.Pitaka.color;
}
