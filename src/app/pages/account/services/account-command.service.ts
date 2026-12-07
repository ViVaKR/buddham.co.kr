import { HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { BaseCommandService } from '@app/core/services/base/base-command.service';
import { FormControlsOf } from '@app/core/services/form/generic-form.service';
import { AccountKarmaService } from '@app/pages/account/services/account-karma.service';
import { IUserInfoPayload } from '@app/pages/user-info/interfaces/i-user-info';

@Service()
export class AccountCommandService extends BaseCommandService {
  // 💡 BaseCursorPagedService를 상속받은 AccountService 대신 가벼운 AccountKarmaService 주입!
  private readonly service = inject(AccountKarmaService);
  // private readonly service = inject(AccountService);
  public override async execute(form: FormGroup<FormControlsOf<IUserInfoPayload>>): Promise<boolean> {

    if (this.loading()) return false;

    if (form.invalid) {
      form.markAllAsTouched();
      this.handleError('입력값을 확인해 주세요.', '입력 오류');
      return false;
    }

    const payload = form.getRawValue() as IUserInfoPayload;
    this.loading.set(true);
    this.loader.show();

    try {

      const res = await this.service.updateUserInfo(payload);

      if (res.isSuccess) {
        this.handleSuccess(res.message);
        return true;
      }
      // 200 이지만 isSuccess = false 인 경우만 여기서 알림
      this.handleError(res.message || '회원정보 수정 실패')
      return false;
    }
    catch (err: unknown) {
      // HTTP 오류는 인터셉터가 이미 알림을 띄웠으므로 여기서는 띄우지 않는다.
      if (!(err instanceof HttpErrorResponse)) {
        this.handleSystemError(err instanceof Error ? err.message : String(err));
      }
      return false;
    }
    finally {
      this.loading.set(false);
      this.loader.hide();
    }
  }
}
