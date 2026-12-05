import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BaseDirective } from '@app/core/directives/base.directive';
import MainLayout from '@layout/main-layout/main-layout';
@Component({
  imports: [
    MainLayout
  ],
  selector: 'pitaka',
  styleUrl: './pitaka.scss',
  templateUrl: './pitaka.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  hostDirectives: [BaseDirective]
})
export default class Pitaka { }
