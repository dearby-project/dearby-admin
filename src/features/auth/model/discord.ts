import { signIn } from '@/entities/session';
import { randomToken, sha256Base64Url } from '@/shared/lib';
import { DISCORD_CALLBACK_PATH, DISCORD_CLIENT_ID } from '../config';
import { signInErrorMessage } from './errors';

// 디스코드 로그인(PKCE, 웹과 같은 흐름): 디스코드 화면으로 이동했다가 콜백 페이지로 돌아온다.
// 떠나기 전에 verifier·state와 돌아갈 화면을 sessionStorage(이 탭에만 남는다)에 두고, 콜백에서 한 번 꺼내 쓴다.

type Pending = { verifier: string; state: string; returnTo: string };

const PENDING_KEY = 'dearby-admin-sign-in';

function takePending(): Pending | null {
  const raw = sessionStorage.getItem(PENDING_KEY);
  sessionStorage.removeItem(PENDING_KEY);
  try {
    return raw ? (JSON.parse(raw) as Pending) : null;
  } catch {
    return null;
  }
}

/** 같은 사이트 안 경로만 돌아갈 곳으로 받는다 */
const safePath = (path: string | undefined) =>
  path?.startsWith('/') && !path.startsWith('//') ? path : '/';

const redirectUri = () => location.origin + DISCORD_CALLBACK_PATH;

/** 디스코드 인가 화면으로 보낸다(서버 docs/api/auth.md "디스코드" 1·2단계). 로그인하면 지금 화면으로 돌아온다. */
export async function startDiscordSignIn() {
  const verifier = randomToken();
  const state = randomToken(16);
  const params = {
    response_type: 'code',
    client_id: DISCORD_CLIENT_ID,
    scope: 'openid identify email',
    redirect_uri: redirectUri(),
    state,
    code_challenge: await sha256Base64Url(verifier),
    code_challenge_method: 'S256',
  };
  sessionStorage.setItem(
    PENDING_KEY,
    JSON.stringify({
      verifier,
      state,
      returnTo: location.pathname + location.search,
    } satisfies Pending),
  );
  const query = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  location.assign(`https://discord.com/oauth2/authorize?${query}`);
}

export type RedirectResult =
  | { ok: true; returnTo: string }
  | { ok: false; returnTo: string; message: string };

async function complete(query: URLSearchParams): Promise<RedirectResult> {
  const pending = takePending();
  const returnTo = safePath(pending?.returnTo);
  const fail = (message: string): RedirectResult => ({
    ok: false,
    returnTo,
    message,
  });
  const error = query.get('error');
  if (error === 'access_denied') return fail('로그인을 취소했어요');
  const code = query.get('code');
  if (!pending || !code || error)
    return fail('로그인하지 못했어요. 다시 시도해 주세요');
  // 보낸 state와 같은지, 발급자가 디스코드인지(있을 때) 확인한다(3단계)
  const iss = query.get('iss');
  if (
    query.get('state') !== pending.state ||
    (iss && iss !== 'https://discord.com')
  ) {
    return fail('로그인 요청이 맞지 않아요. 다시 시도해 주세요');
  }
  try {
    await signIn('discord', {
      code,
      codeVerifier: pending.verifier,
      redirectUri: redirectUri(),
    });
    return { ok: true, returnTo };
  } catch (e) {
    return fail(signInErrorMessage(e));
  }
}

// 개발 모드의 Strict Mode가 효과를 두 번 돌려도 code를 한 번만 쓴다(같은 주소면 같은 결과)
const completions = new Map<string, Promise<RedirectResult>>();

/** 콜백 페이지에서 돌아온 주소의 code로 로그인을 마친다(디스코드 3·4단계). */
export function completeDiscordSignIn(): Promise<RedirectResult> {
  const key = location.href;
  let completion = completions.get(key);
  if (!completion) {
    completion = complete(new URLSearchParams(location.search));
    completions.set(key, completion);
  }
  return completion;
}
