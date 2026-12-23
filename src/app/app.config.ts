import {
  ApplicationConfig,
  inject,
  LOCALE_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions
} from '@angular/router';
import localeKo from '@angular/common/locales/ko';
import { routes } from './app.routes';
import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { COMPOSITION_BUFFER_MODE } from '@angular/forms';
import { AuthService } from '@app/core/services/auth/auth.service';
import { SignOutService } from '@app/core/services/auth/sign-out.service';
import { tokenInterceptor } from '@app/core/interceptors/token-interceptor';
import { httpErrorInterceptor } from '@app/core/interceptors/http-error-interceptor';

registerLocaleData(localeKo);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(), // 에러 처리
    provideZonelessChangeDetection(), // 변경감지
    provideRouter(
      routes,
      withViewTransitions({ skipInitialTransition: true }),
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
      withComponentInputBinding(),
    ),

    // ──────────────────────────────────────────────────────
    // 앱 초기화 — 새로고침 세션 복구
    // ──────────────────────────────────────────────────────
    provideAppInitializer(async () => {
      const authService = inject(AuthService);
      const signOutService = inject(SignOutService);

      // 토큰 갱신 + 유저 로드 + setInitialized 는 AuthService.restoreSession() 안에서 끝난다
      const result = await authService.restoreSession();
      if (result === 'expired') await signOutService.clearAll();   // 서버가 세션을 확정적으로 거부한 경우에만
    }),

    provideHttpClient(withInterceptors([tokenInterceptor, httpErrorInterceptor])),
    { provide: COMPOSITION_BUFFER_MODE, useValue: false },
    { provide: LOCALE_ID, useValue: 'ko-KR' },
  ],
};
