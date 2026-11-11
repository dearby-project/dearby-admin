import { ApiError } from '@/shared/api';
import { authorizedFetch } from '@/entities/session';

// 업로드 API(docs/api/uploads.md): 올릴 주소를 받고(POST /v1/uploads) 브라우저가 저장소에 바로 PUT한 뒤
// 업로드 id를 프로그램 본문의 cover · logo에 {uploadId, width, height}로 보낸다.
// 조직 로고 업로드(entities/organization)와 같은 흐름이고 용도만 다르다(엔티티끼리는 서로 부르지 않는다)

export type ImagePurpose = 'PROGRAM_COVER' | 'PROGRAM_LOGO';

/** 서버 규칙: png · jpeg · webp, 커버 5MB · 로고 2MB까지 */
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const IMAGE_MAX_BYTES: Record<ImagePurpose, number> = {
  PROGRAM_COVER: 5 * 1024 * 1024,
  PROGRAM_LOGO: 2 * 1024 * 1024,
};

type Ticket = {
  id: string;
  method: 'PUT';
  url: string;
  headers: Record<string, string>;
};

/** 이미지의 픽셀 크기. 서버는 이미지를 열지 않아 올리는 쪽이 재서 보낸다. 열지 못하면 null */
export async function measureImage(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

/** 이미지를 올리고 업로드 id를 돌려준다. 저장소 쪽 실패는 code UPLOAD_PUT_FAILED의 ApiError다 */
export async function uploadProgramImage(file: File, purpose: ImagePurpose) {
  const ticket = await authorizedFetch<Ticket>('/v1/uploads', {
    method: 'POST',
    body: { purpose, contentType: file.type, size: file.size },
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
