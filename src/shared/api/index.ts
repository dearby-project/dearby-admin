/** API 오류. 화면은 status와 code로 나누고, detail은 서버가 사용자에게 보여도 된다고 준 문장이다(ProblemDetail). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail?: string,
    readonly code?: string,
    /** 본문의 그 밖 칸(서버가 더 실은 것, 예: 409 TRACK_FULL의 trackId · trackName) */
    readonly extra: Record<string, unknown> = {},
  ) {
    super(detail ?? `API ${status}`);
    this.name = 'ApiError';
  }
}

/**
 * API 서버 주소(/v1 앞까지). 서버(라우트 핸들러·서버 컴포넌트)에서만 쓴다: NEXT_PUBLIC_ 값이 아니라 브라우저에서는 비어 있다.
 * next.config.ts의 rewrites와 같은 값을 실행할 때 읽는다.
 */
export const API_ORIGIN = (
  process.env.API_ORIGIN ?? 'http://localhost:8080'
).replace(/\/$/, '');

type ApiPath = `/v1/${string}` | `/api/${string}`;

/**
 * 브라우저에서 API를 부른다. /v1 요청은 next.config.ts의 rewrites가 API_ORIGIN으로 넘기니
 * 브라우저가 보기에는 같은 주소라 CORS가 없다. /api는 이 앱의 라우트 핸들러(로그인 쿠키를 다루는 BFF)다.
 * 서버 컴포넌트에서는 상대 주소를 쓸 수 없어 이 함수를 쓰지 않는다.
 */
export async function apiFetch<T>(
  path: ApiPath,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const body = (await response.json().catch(() => undefined)) as
      Record<string, unknown> | undefined;
    const text = (value: unknown) =>
      typeof value === 'string' ? value : undefined;
    throw new ApiError(
      response.status,
      text(body?.detail),
      text(body?.code),
      body && typeof body === 'object' ? body : {},
    );
  }
  return response.status === 204
    ? (undefined as T)
    : ((await response.json()) as T);
}

/** POST. 본문이 있으면 JSON으로 보낸다. */
export function apiPost<T>(path: ApiPath, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: 'POST',
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
}

/** 대상이 이미 바뀌었을 수 있는 오류(400 · 404: 다른 운영자가 먼저 고치거나 지움)라 목록을 다시 불러야 하는지 */
export const isStaleError = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);

/**
 * 화면에 보일 오류 문장: 서버가 준 안내(detail)가 있으면 그것, 없으면(연결 실패 등) fallback.
 * 403의 서버 안내는 사용자용 문장이 아니라 바꾼다(역할을 받은 뒤 새로 고치지 않아 토큰에 역할이 없을 때 등)
 */
export function errorMessage(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status === 403)
    return '권한을 확인하지 못했어요. 새로 고친 뒤 다시 시도해 주세요';
  return error.detail || fallback;
}
