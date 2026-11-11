import { NextResponse, type NextRequest } from 'next/server';
import {
  callApi,
  clearSessionCookie,
  isAdminOrigin,
  notFromAdmin,
  refreshTokenOf,
} from '../bff';

// 서버의 refresh token을 무효로 하고 쿠키를 지운다. 서버에 닿지 못해도 쿠키는 지운다(그 토큰은 서버에서 만료될 때까지 남는다)
export async function POST(request: NextRequest) {
  if (!isAdminOrigin(request)) return notFromAdmin();
  const refreshToken = refreshTokenOf(request);
  if (refreshToken) await callApi('/v1/auth/logout', { refreshToken });
  return clearSessionCookie(new NextResponse(null, { status: 204 }));
}
