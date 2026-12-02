import { Injectable, Service } from '@angular/core';

@Service()
export class TokenStorage {

  private readonly ACCESS_TOKEN = 'access_token';
  private readonly REFRESH_TOKEN = 'refresh_token';
  private readonly TRUSTED_DEVICE_PREFIX = 'trusted_device:';

  // 🔹 Access Token
  saveAccessToken(token: string) {
    localStorage.setItem(this.ACCESS_TOKEN, token);
  }

  // 🔹 Access Token 조회
  getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_TOKEN);
  }

  // 🔹 Refresh Token
  saveRefreshToken(token: string) {
    localStorage.setItem(this.REFRESH_TOKEN, token);
  }

  // 🔹 Refresh Token 조회
  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN);
  }

  // 🔹 (선택) 두 토큰 한번에 저장
  saveTokens(accessToken: string, refreshToken: string): void {
    this.saveAccessToken(accessToken);
    this.saveRefreshToken(refreshToken);
  }

  // 🔹 토큰 존재 여부 체크

  hasTokens(): boolean {
    return this.getAccessToken() !== null && this.getRefreshToken() !== null;
  }

  // 🔹 토큰 만료 체크 (JWT 디코딩)
  /**
   * 토큰 만료 여부 (JWT payload 의 exp).
   * - JWT 는 base64url 이므로 '-' '_' 를 치환해야 atob 이 실패하지 않는다.
   *   (한글 클레임이 있으면 확률적으로 '-' '_' 가 섞여 예전 코드는 "항상 만료"로 판정할 수 있었음)
   * - leeway: 만료 직전 토큰을 보냈다가 401 을 받는 일을 줄이기 위한 여유(초)
   */
  isAccessTokenExpired(leewaySeconds = 30): boolean {
    const token = this.getAccessToken();
    if (!token) return true;

    const payload = this.decodePayload(token);
    if (typeof payload?.exp !== 'number') return true;

    return ((payload.exp * 1000) - (leewaySeconds * 1_000)) < Date.now();
  }

  clear(): void {
    localStorage.removeItem(this.ACCESS_TOKEN);
    localStorage.removeItem(this.REFRESH_TOKEN);
  }

  // ── 신뢰 기기 토큰 (서버가 발급한 랜덤 토큰, 계정(email)별로 보관) ──────────
  getTrustedDeviceToken(email: string): string | null {
    return localStorage.getItem(this.trustedKey(email));
  }

  saveTrustedDeviceToken(email: string, token: string): void {
    localStorage.setItem(this.trustedKey(email), token);
  }

  clearTrustedDeviceToken(email: string): void {
    localStorage.removeItem(this.trustedKey(email));
  }

  private trustedKey(email: string): string {
    return this.TRUSTED_DEVICE_PREFIX + email.trim().toLowerCase();
  }

  private decodePayload(token: string): { exp?: number } | null {
    try {
      const part = token.split('.')[1];
      if (!part) return null;

      const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return null;
    }
  }

}
