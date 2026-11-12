import { BRANDFETCH_CLIENT_ID } from '../config';
import type { OrganizationKind } from '../model/types';

type ThumbnailFields = {
  logoUrl: string | null;
  autoIconUrl: string | null;
  homepageDomain: string | null;
  kind: OrganizationKind | null;
};

/**
 * 썸네일 이미지 주소를 시도할 순서대로(서버 docs/api/organization.md "썸네일"): 로고 → 서버가 홈페이지에서 받은 자동 아이콘 → 회사의 Brandfetch 로고.
 * Brandfetch는 종류가 COMPANY일 때만, 클라이언트 id가 있을 때만 쓴다(hotlink, fallback/404로 로고가 없으면 진짜 404를 받아 다음 단계로 넘어간다).
 * 학교 · 정부기관은 교육청 · 기관 공용 주소를 써서 상위 도메인의 로고나 같은 기본 그림이 오므로 부르지 않고, 종류를 모르면(null) 부르지 않는다.
 * 모두 없으면 빈 목록이고 그리는 쪽이 종류 아이콘 → 첫 글자로 넘어간다
 */
export function thumbnailSources({
  logoUrl,
  autoIconUrl,
  homepageDomain,
  kind,
}: ThumbnailFields) {
  const brandfetch =
    kind === 'COMPANY' && homepageDomain && BRANDFETCH_CLIENT_ID
      ? `https://cdn.brandfetch.io/${encodeURIComponent(homepageDomain)}/fallback/404/icon?c=${encodeURIComponent(BRANDFETCH_CLIENT_ID)}`
      : null;
  return [logoUrl, autoIconUrl, brandfetch].filter((source): source is string =>
    Boolean(source),
  );
}
