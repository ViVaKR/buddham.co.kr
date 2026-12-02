import { IAuthIdentity } from "@app/core/interfaces/api/identity/i-auth.identity";

export interface ITwoFactorVerifyIdentity {
    recoveryCodes: string[];
    message?: string;

    /** 2FA 활성화로 SecurityStamp 가 바뀌어 재발급된 세션 (현재 로그인을 이어가기 위함) */
    session?: IAuthIdentity;
}
