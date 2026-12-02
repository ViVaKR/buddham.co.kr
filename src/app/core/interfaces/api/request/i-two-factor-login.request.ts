export interface ITwoFactorLoginRequest {

    /** 비밀번호 단계 통과 후 서버가 내려준 5분짜리 대기 토큰 */
    twoFactorToken: string;
    code: string;
    rememberDevice: boolean;

    /** 신뢰 기기 목록에 표시할 이름 (선택) */
    deviceName: string;
}
