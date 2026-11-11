import { NextResponse, type NextRequest } from 'next/server';
import { API_ORIGIN } from '@/shared/api';

// 로그인 BFF(웹 src/app/api/auth와 같은 방식): 브라우저 대신 API 서버의 로그인·refresh·로그아웃을 부르고 refresh token을 httpOnly 쿠키로 둔다.
// 브라우저 자바스크립트는 refresh token을 보지 못하고, access token만 응답 본문으로 받아 메모리에 둔다.

// 웹의 dearby_refresh와 이름을 나눈다: 로컬에서 웹(3000)과 어드민(3001)을 함께 띄우면 쿠키는 포트를 가리지 않아 같은 이름이면 서로 덮는다
const REFRESH_COOKIE = 'dearby_admin_refresh';
// 쿠키는 이 BFF 경로에만 실려 간다. 수명은 서버 refresh token(90일)과 같다
const sessionCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/auth',
  maxAge: 60 * 60 * 24 * 90,
} as const;

/**
 * 이 어드민의 주소(스킴 · 호스트 · 포트). 로그인 경로는 이 출처에서 보낸 요청만 받는다.
 * 대소문자 · 기본 포트 · 끝 / 차이는 URL로 맞춘다. 운영 빌드에서 값이 없거나 주소 모양이 아니면 기본값(localhost)으로 두지 않고 모두 막는다
 */
const ADMIN_ORIGIN = process.env.ADMIN_ORIGIN
  ? (URL.parse(process.env.ADMIN_ORIGIN)?.origin ?? null)
  : process.env.NODE_ENV === 'production'
    ? null
    : 'http://localhost:3001';

/** 로그인을 넘기는 제공자(서버 /v1/auth/{provider}) */
export const PROVIDERS = new Set(['google', 'apple', 'discord']);

type TokenPair = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; roles: string[] };
};

/** ProblemDetail 모양 오류 응답 */
export function problem(status: number, detail: string) {
  return NextResponse.json(
    { type: 'about:blank', status, detail },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

/**
 * CSRF 막기: 쿠키를 쓰거나 만드는 요청은 어드민 화면에서 보낸 것만 받는다(Origin이 ADMIN_ORIGIN과 같아야 한다).
 * 웹은 요청 받은 주소(Host)와 견주지만 어드민은 정한 주소 하나만 받아, 미리 보기 배포 같은 다른 주소에서는 로그인하지 못한다
 */
export function isAdminOrigin(request: NextRequest) {
  if (!ADMIN_ORIGIN) {
    console.error(
      'ADMIN_ORIGIN이 없거나 주소 모양이 아니라 로그인 요청을 모두 막는다',
    );
    return false;
  }
  return request.headers.get('origin') === ADMIN_ORIGIN;
}

export function refreshTokenOf(request: NextRequest) {
  return request.cookies.get(REFRESH_COOKIE)?.value;
}

/** API 서버에 JSON POST. 닿지 못하면 null */
export async function callApi(
  path: `/v1/${string}`,
  body: unknown,
): Promise<Response | null> {
  try {
    return await fetch(`${API_ORIGIN}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    return null;
  }
}

/** 서버 오류는 상태와 ProblemDetail 본문을 그대로 넘긴다 */
export async function passThrough(upstream: Response) {
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: {
      'Content-Type':
        upstream.headers.get('content-type') ?? 'application/json',
    },
  });
}

/** 로그인·refresh 성공(TokenPair): refresh token은 쿠키에 넣고 본문에서는 뺀다 */
export async function sessionResponse(upstream: Response) {
  const { accessToken, refreshToken, user } =
    (await upstream.json()) as TokenPair;
  const response = NextResponse.json(
    { accessToken, user },
    { headers: { 'Cache-Control': 'no-store' } },
  );
  response.cookies.set(REFRESH_COOKIE, refreshToken, sessionCookie);
  return response;
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(REFRESH_COOKIE, '', { ...sessionCookie, maxAge: 0 });
  return response;
}

export const notFromAdmin = () =>
  problem(403, '어드민 화면에서 보낸 요청이 아니에요');

export const unreachable = () =>
  problem(502, '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요');
