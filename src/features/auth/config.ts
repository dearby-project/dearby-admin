// 제공자 클라이언트 id(공개 값, 웹과 같은 값). NEXT_PUBLIC_ 값은 빌드할 때 화면 코드에 들어간다. 비어 있으면 그 버튼을 숨긴다.
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
/** 애플 Services ID(Apple JS의 clientId). 서버 APPLE_CLIENT_IDS에도 들어 있어야 한다(ID 토큰 aud) */
export const APPLE_SERVICES_ID =
  process.env.NEXT_PUBLIC_APPLE_SERVICES_ID ?? '';
export const DISCORD_CLIENT_ID =
  process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID ?? '';

/** 디스코드가 돌려보내는 이 어드민의 주소. 서버 DISCORD_REDIRECT_URIS와 디스코드 포털에 글자 그대로 등록한다(포트 포함). */
export const DISCORD_CALLBACK_PATH = '/auth/discord/callback';
