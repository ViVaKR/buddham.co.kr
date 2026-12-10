import { Component, computed, inject } from '@angular/core';
import { TitleLayout } from '@app/layout/title-layout/title-layout';
import { BodyLayout } from '@app/layout/body-layout/body-layout';
import { Paths } from '@app/data/menu-data';
import { PitakaService } from '@app/pages/pitaka/services/pitaka.service';
import { httpResource } from '@angular/common/http';
import { IDataResponse } from '@app/core/interfaces/api/i-response';
import { IScripture } from '@app/pages/pitaka/interfaces/i-pitaka';
import { RouterLink } from '@angular/router';
import { UserStore } from '@app/core/services/auth/user.store';
import { EDITOR_ROLES } from '@app/pages/pitaka/pitaka-roles';
@Component({
  imports: [TitleLayout, BodyLayout, RouterLink],
  selector: 'pitaka-samsara',
  styleUrl: './pitaka-samsara.scss',
  templateUrl: './pitaka-samsara.html',
})
export default class PitakaSamsara {
  title = Paths.Pitaka.ko;
  color = Paths.Pitaka.color;
  private readonly userStore = inject(UserStore);
  private readonly service = inject(PitakaService);

  readonly canEdit = computed(() => this.userStore.hasAnyRole(EDITOR_ROLES));

  readonly list = httpResource<IDataResponse<IScripture[]>>(() => `${this.service.url}/GetListALL`);
  readonly baskets = { sutta: '경장', vinaya: '율장', abhidhamma: '논장' } as const;
}
