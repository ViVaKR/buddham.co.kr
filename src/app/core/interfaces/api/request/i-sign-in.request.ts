export interface ISignInModel {
  email: string;
  password: string;
}

export interface ISignInRequest extends ISignInModel {
  /** 서버가 발급해 준 신뢰 기기 토큰 (없으면 생략) */
  trustedDeviceToken?: string;
}
