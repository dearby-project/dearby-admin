import { ApiError } from '@/shared/api';
import { authorizedFetch } from '@/entities/session';

// 업로드 API(docs/api/uploads.md): 올릴 주소를 받고(POST /v1/uploads, 이 앱의 rewrites를 거쳐 같은 출처)
// 브라우저가 저장소(S3)에 바로 PUT한 뒤 업로드 id를 조직 본문의 logoUploadId로 보낸다

/** 서버 규칙: ORGANIZATION_LOGO는 png · jpeg · webp, 2MB(1024×1024바이트)까지 */
export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

type Ticket = {
  id: string;
  method: 'PUT';
  url: string;
  headers: Record<string, string>;
};

/** 로고 파일을 올리고 업로드 id를 돌려준다. 저장소 쪽 실패는 code UPLOAD_PUT_FAILED의 ApiError다 */
export async function uploadOrganizationLogo(file: File) {
  const ticket = await authorizedFetch<Ticket>('/v1/uploads', {
    method: 'POST',
    body: {
      purpose: 'ORGANIZATION_LOGO',
      contentType: file.type,
      size: file.size,
    },
  });
  // 이 PUT은 저장소로 가는 요청이라 토큰 · 쿠키를 붙이지 않고, 받은 헤더만 그대로 붙인다
  const failed = (status: number) =>
    new ApiError(status, undefined, 'UPLOAD_PUT_FAILED');
  const response = await fetch(ticket.url, {
    method: ticket.method,
    headers: ticket.headers,
    body: file,
    credentials: 'omit',
  }).catch(() => {
    throw failed(0);
  });
  if (!response.ok) throw failed(response.status);
  return ticket.id;
}
