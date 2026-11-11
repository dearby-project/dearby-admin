// Brandfetch Logo API의 공개 클라이언트 id(웹과 같은 값). NEXT_PUBLIC_ 값은 빌드할 때 화면 코드에 들어간다.
// 비어 있으면 홈페이지 도메인 로고 단계를 건너뛴다
export const BRANDFETCH_CLIENT_ID =
  process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID ?? '';
