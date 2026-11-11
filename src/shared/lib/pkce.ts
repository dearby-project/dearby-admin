function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** 무작위 값(base64url). 32바이트면 43자로, PKCE verifier 조건(43~128자, 영문·숫자·-_)에 맞는다. */
export function randomToken(bytes = 32) {
  return base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

/** BASE64URL(SHA256(text)), 패딩 없음(43자). 디스코드 로그인의 code_challenge에 쓴다. */
export async function sha256Base64Url(text: string) {
  return base64Url(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)),
    ),
  );
}
