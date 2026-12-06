// #region Imports
import {
  Component,
  ChangeDetectionStrategy, input,
  inject, computed, effect
} from '@angular/core';
import { BodyLayout } from '@layout/body-layout/body-layout';
import { TitleLayout } from '@layout/title-layout/title-layout';
import { Paths } from '@data/menu-data';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { IGuideView } from '@app/core/interfaces/api/request/i-guide.request';
import { ILoadingState } from '@app/core/interfaces/ui/i-loading-state';
import { GuideService } from '@app/pages/guide/services/guide.service';
import { BaseFormDirective } from '@app/core/directives/base-form.directive';
import { CommonModule } from '@angular/common';
import { MATERIAL_COMMON } from '@app/shared/imports/material-imports';
// #endregion

@Component({
  selector: 'guide-vipassana',
  imports: [
    BodyLayout,
    TitleLayout,
    CommonModule,
    ...MATERIAL_COMMON,
  ],
  templateUrl: './guide-vipassana.html',
  styleUrl: './guide-vipassana.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export default class GuideVipassana extends BaseFormDirective {

  readonly title = Paths.Guide.ko;
  readonly color = Paths.Guide.color;

  readonly service = inject(GuideService);

  readonly id = input<number, string | undefined>(undefined,
    { transform: (value) => (value ? Number(value) : 0), });


  private data$ = toObservable(this.id).pipe(
    switchMap((id) => {
      // transform에 의해 id가 없으면 0으로 들어오므로 명확하게 방어선 구축!
      if (!id || id === 0) {
        return of<ILoadingState<IGuideView>>({ data: null, loading: false, error: null });
      }
      return this.service.getById(id).pipe(
        map<any, ILoadingState<IGuideView>>((res) => {
          if (res.isSuccess) {
            return { data: res.content ?? null, loading: false, error: null }
          }
          return { data: null, loading: false, error: null };
        }),
        startWith<ILoadingState<IGuideView>>({ data: null, loading: false, error: null }),
        catchError((err) =>
          of<ILoadingState<IGuideView>>({ data: null, loading: false, error: err }),
        ),
      );
    })
  );

  private state = toSignal(this.data$, {
    initialValue: { data: null, loading: false, error: null }
  });

  data = computed(() => this.state().data);
  isLoading = computed(() => this.state().loading);
  error = computed(() => this.state().error);

  constructor() {
    super();

    effect(() => {
      if (this.service.mutatedTrigger() > 0) {
        this.service.reload();
      }
    })
  }

  override onSubmit(event: MouseEvent): Promise<void> {
    throw new Error('Method not implemented.');
  }

}
