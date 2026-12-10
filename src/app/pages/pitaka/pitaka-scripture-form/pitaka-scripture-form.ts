import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { FormGroup, FormGroupDirective } from '@angular/forms';
import { FormControlsOf, GenericFormService } from '@app/core/services/form/generic-form.service';
import { BASKET_OPTIONS, IScripture, IScriptureForm } from '@app/pages/pitaka/interfaces/i-pitaka';
import { ScriptureCommandService } from '@app/pages/pitaka/services/pitaka-command.service';
import { createScriptureConfig } from '@app/pages/pitaka/services/pitaka-form.config';
import { FORM_TEMPLATES } from '@app/shared/constants/form.constants';
import { MATERIAL_COMMON } from '@app/shared/imports/material-imports';

@Component({
  imports: [
    ...MATERIAL_COMMON
  ],
  selector: 'pitaka-scripture-form',
  styleUrl: './pitaka-scripture-form.scss',
  templateUrl: './pitaka-scripture-form.html',
})
export class PitakaScriptureForm {

  private readonly fbService = inject(GenericFormService);
  private readonly command = inject(ScriptureCommandService);

  /** 수정할 경전. null 이면 새로 등록한다 */
  readonly scripture = input<IScripture | null>(null);

  /** 저장이 끝난 경전의 id */
  readonly saved = output<number>();
  readonly closed = output<void>();

  readonly baskets = BASKET_OPTIONS;
  readonly matcher = this.fbService.matcher;
  readonly loading = this.command.loading;
  readonly submitLabel = computed(() => this.scripture() ? '수정' : '등록');
  private readonly formDirective = viewChild<FormGroupDirective>(FORM_TEMPLATES.DIRECTIVE_NAME);

  /** 입력으로 받은 경전이 바뀌면 폼도 새로 만든다 */
  readonly form = computed<FormGroup<FormControlsOf<IScriptureForm>>>(() =>
    this.fbService.build(createScriptureConfig(this.scripture())),
  );

  hasAnyError(field: keyof IScriptureForm): boolean {
    return this.fbService.hasAnyError(this.form(), field, this.formDirective());
  }

  errorMessage(field: keyof IScriptureForm): string {
    return this.fbService.getErrorMessage(this.form(), field, this.formDirective());
  }
  async onSubmit(): Promise<void> {
    const id = await this.command.execute(this.form(), this.scripture()?.id);
    if (id !== null) this.saved.emit(id);
  }

}
