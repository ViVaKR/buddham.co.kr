import { getTitle, NavKey, Paths } from "@app/data/menu-data";
import { buildStandardRoutes } from "@app/pages/route.factor";
import { Roles } from "@app/shared/constants/roles.contants";
export default buildStandardRoutes(
  [Paths.Pitaka.url], // 1
  getTitle, // 2
  undefined, // 3
  // 메뉴의 '관(觀)'을 경전 번호 없이 누르면 목록으로 보낸다
  [{ path: 'vipassana', pathMatch: 'full', redirectTo: 'samsara' }],
  {
    defaultPath: NavKey.Mandala,
    showHeader: true,
    showLeft: true,
    showFooter: false,
    roleOverrides: {
      mandala: Roles.Public,
      samsara: Roles.Public,
      karma: Roles.Editor,
      vipassana: Roles.Public
    },
    disabledOverrides: {
      karma: true
    }
  }
);
