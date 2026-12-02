export interface IAuthIdentity {
    // isSuccess: boolean;
    userId?: string;
    email?: string;
    token?: string;
    refreshToken?: string;
    refreshTokenExpiry?: string;
    emailConfirmed?: boolean;
    showEmailWarning?: boolean;
    requiresTwoFactor?: boolean;
    hasTwoFactorEnabled?: boolean;

    /** 2단계 대기 토큰 (requiresTwoFactor=true 일 때만) */
    twoFactorToken?: string;

    /** 신뢰 기기 토큰 (2FA 성공 + '이 기기 기억' 일 때만, 이 응답에서 한 번만 내려옴) */
    trustedDeviceToken?: string;
}
