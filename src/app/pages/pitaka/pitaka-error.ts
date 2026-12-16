import { HttpErrorResponse } from '@angular/common/http';

/** 편찬실 화면 안에 보여 줄 오류 문구. 서버가 준 message 를 가장 먼저 쓴다 */
export function pitakaErrorText(error: unknown, on409?: string): string {
  const http = error instanceof HttpErrorResponse ? error : null;
  const body = http?.error;
  const server = body && typeof body === 'object' && typeof body.message === 'string' && body.message ? body.message : null;

  switch (http?.status) {
    case 0: return '네트워크 연결을 확인해 주세요.';
    case 403: return server ?? '편찬 권한이 없습니다.';
    case 409: return server ?? on409 ?? '이미 처리된 내용과 충돌합니다.';
    default: return server ?? '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
  }
}
