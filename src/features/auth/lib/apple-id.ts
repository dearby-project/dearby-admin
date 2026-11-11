// Sign in with Apple JS(https://developer.apple.com/documentation/signinwithapplejs)에서 쓰는 것만 적은 타입
type AppleId = {
  auth: {
    init(config: {
      clientId: string;
      scope: string;
      redirectURI: string;
      nonce: string;
      usePopup: boolean;
    }): void;
    renderButton(): void;
  };
};

/** 팝업 로그인 성공(AppleIDSignInOnSuccess의 detail.data). user는 처음 허락할 때만 온다 */
export type AppleSignInData = {
  authorization: { code: string; id_token: string; state?: string };
  user?: { email?: string; name?: { firstName?: string; lastName?: string } };
};

declare global {
  interface Window {
    AppleID?: AppleId;
  }
}

let loading: Promise<AppleId> | null = null;

/** 한국어 버튼 문구로 Apple JS를 한 번만 불러온다. 실패하면 다음에 다시 시도한다. */
export function loadAppleId(): Promise<AppleId> {
  loading ??= new Promise<AppleId>((resolve, reject) => {
    const script = document.createElement('script');
    script.src =
      'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/ko_KR/appleid.auth.js';
    script.async = true;
    script.onload = () =>
      window.AppleID
        ? resolve(window.AppleID)
        : reject(new Error('Apple JS 없음'));
    script.onerror = () => reject(new Error('Apple JS를 불러오지 못함'));
    document.head.append(script);
  }).catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

/** 첫 허락 때만 오는 이름. 한글 이름은 성+이름을 붙여 쓴다(서버 애플 웹 방식과 같은 규칙) */
function appleDisplayName(user: AppleSignInData['user']) {
  const first = user?.name?.firstName?.trim() ?? '';
  const last = user?.name?.lastName?.trim() ?? '';
  if (!first && !last) return undefined;
  return /[가-힣]/.test(first + last)
    ? last + first
    : [first, last].filter(Boolean).join(' ');
}

/** 팝업을 사용자가 닫거나 취소했을 때 오는 오류 코드인지(그때는 안내하지 않는다) */
export const isAppleCancel = (code: string) =>
  code === 'popup_closed_by_user' || code === 'user_cancelled_authorize';

/**
 * Apple JS 인가 요청의 redirectURI. 팝업이 결과를 이 화면으로 보내도록 같은 출처이고, Services ID의 Return URLs에 등록한다.
 * 서버가 code를 애플 토큰으로 바꿀 때 인가 요청과 같은 값이 필요해 본문의 redirectUri로도 보낸다(서버 APPLE_REDIRECT_URIS, #68)
 */
export const appleRedirectUri = () => `${location.origin}/`;

/** 팝업 로그인 성공 자료를 서버 본문({idToken, nonce, code, displayName, redirectUri})으로 바꾼다. 로그인과 연결이 같은 본문이다 */
export const appleCredential = (data: AppleSignInData, nonce: string) => ({
  idToken: data.authorization.id_token,
  nonce,
  code: data.authorization.code,
  displayName: appleDisplayName(data.user),
  redirectUri: appleRedirectUri(),
});
