/** 로그인 화면이 비밀번호 검증 후 넘겨주는 값 (router state 로 전달, 새로고침 대비 sessionStorage 에 보관) */
interface IPendingTwoFactor {
  email: string;
  twoFactorToken: string;
}
