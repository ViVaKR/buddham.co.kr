import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { FormGroup, FormGroupDirective } from '@angular/forms';
import { FormControlsOf, GenericFormService } from '@app/core/services/form/generic-form.service';
import { EDITION_KIND_OPTIONS, IEdition, IEditionForm, LANGUAGE_PRESETS } from '@app/pages/pitaka/interfaces/i-pitaka';
import { EditionCommandService } from '@app/pages/pitaka/services/pitaka-command.service';
import { createEditionConfig } from '@app/pages/pitaka/services/pitaka-form.config';
import { FORM_TEMPLATES } from '@app/shared/constants/form.constants';
import { MATERIAL_COMMON } from '@app/shared/imports/material-imports';

@Component({
  imports: [
    ...MATERIAL_COMMON
  ],
  selector: 'pitaka-edition-form',
  styleUrl: './pitaka-edition-form.scss',
  templateUrl: './pitaka-edition-form.html',
})
export class PitakaEditionForm {
  private readonly fbService = inject(GenericFormService);
  private readonly command = inject(EditionCommandService);

  readonly scriptureId = input.required<number>();
  /** 수정할 판본. null 이면 새로 만든다 */
  readonly edition = input<IEdition | null>(null);
  /** 이 경전의 모든 판본 (저본 후보) */
  readonly editions = input.required<IEdition[]>();

  readonly saved = output<void>();
  readonly closed = output<void>();

  readonly kinds = EDITION_KIND_OPTIONS;
  readonly languages = LANGUAGE_PRESETS;
  readonly matcher = this.fbService.matcher;
  readonly loading = this.command.loading;
  readonly submitLabel = computed(() => (this.edition() ? '수정' : '추가'));

  /** 저본은 같은 경전의 다른 판본만 고를 수 있다 (자기 자신은 뺀다) */
  readonly baseCandidates = computed(() => this.editions().filter((e) => e.id !== this.edition()?.id));

  private readonly formDirective = viewChild<FormGroupDirective>(FORM_TEMPLATES.DIRECTIVE_NAME);

  readonly form = computed<FormGroup<FormControlsOf<IEditionForm>>>(() =>
    this.fbService.build(createEditionConfig(this.edition())),
  );

  hasAnyError(field: keyof IEditionForm): boolean {
    return this.fbService.hasAnyError(this.form(), field, this.formDirective());
  }

  errorMessage(field: keyof IEditionForm): string {
    return this.fbService.getErrorMessage(this.form(), field, this.formDirective());
  }

  async onSubmit(): Promise<void> {
    const ok = await this.command.execute(this.form(), this.scriptureId(), this.edition()?.id);
    if (ok) this.saved.emit();
  }
}
