import { ApiError, apiFetch, apiPost } from '@/shared/api';
import {
  clearSession,
  setSession,
  useSession,
  type Session,
  type SignInProvider,
} from '../model/store';

// 웹 entities/session과 같은 방식이다.
// 세션을 바꾸는 요청(refresh·로그인·로그아웃)은 같은 브라우저의 모든 탭에서 하나씩 돈다.
// refresh token은 쓸 때마다 바뀌어서, 두 요청이 같은 쿠키로 동시에 가면 늦은 쪽이 401을 받고 쿠키를 지운다.
async function exclusive<T>(task: () => Promise<T>): Promise<T> {
  return navigator.locks
    ? navigator.locks.request('dearby-admin-session', task)
    : task();
}

/**
 * 쿠키의 refresh token으로 새 access token을 받는다.
 * 401이면 로그아웃 상태로 두고(BFF가 쿠키도 지운다), 네트워크 오류·5xx면 쿠키와 지금 상태를 그대로 둔다.
 * stale을 주면 그 토큰이 아직 지금 토큰일 때만 받는다(기다리는 동안 다른 요청이 이미 새로 받았으면 그것을 쓴다).
 */
export function refreshSession(stale?: string | null) {
  return exclusive(async () => {
    if (stale !== undefined && useSession.getState().accessToken !== stale)
      return;
    try {
      setSession(await apiPost<Session>('/api/auth/refresh'));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) clearSession();
      else if (useSession.getState().status === 'loading')
        useSession.setState({ status: 'signedOut' });
    }
  });
}

/**
 * 로그인해야 하는 API를 access token을 붙여 부른다. body가 있으면 JSON으로 보낸다.
 * access token은 1분이라 401이면 refresh한 뒤 한 번만 다시 보낸다. refresh도 401이면 로그아웃 상태가 되고 처음 오류를 던진다.
 * 403도 한 번 refresh해 다시 보낸다: 역할은 토큰을 발급할 때 들어가므로 ADMIN을 받은 직후의 토큰에는 아직 없을 수 있다
 * (refresh는 지금 DB의 역할로 새 토큰을 준다). 새 토큰으로도 403이면 그 오류를 던진다
 */
export async function authorizedFetch<T>(
  path: `/v1/${string}`,
  { method = 'GET', body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const send = (token: string | null) =>
    apiFetch<T>(path, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const token = useSession.getState().accessToken;
  try {
    return await send(token);
  } catch (error) {
    if (!(error instanceof ApiError && [401, 403].includes(error.status)))
      throw error;
    await refreshSession(token);
    const renewed = useSession.getState().accessToken;
    if (!renewed || renewed === token) throw error;
    return send(renewed);
  }
}

/** 제공자 증표를 BFF로 보내 로그인한다. 실패하면 ApiError를 그대로 던진다. */
export async function signIn(
  provider: SignInProvider,
  credential: object,
): Promise<Session> {
  const session = await exclusive(() =>
    apiPost<Session>(`/api/auth/login/${provider}`, credential),
  );
  setSession(session);
  return session;
}

/** 서버의 refresh token을 무효로 하고 쿠키를 지운다. 서버에 닿지 못해도 이 브라우저에서는 로그아웃한다. */
export async function signOut() {
  await exclusive(() => apiPost<void>('/api/auth/logout')).catch(
    () => undefined,
  );
  clearSession();
}
