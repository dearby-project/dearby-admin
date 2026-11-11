/** 조직 요약(목록의 items). 미확인 조직은 상위 조직 · 로고 · 색이 없고 첫 글자는 이름에서 온다 */
export type OrganizationSummary = {
  id: string;
  name: string;
  logoUrl: string | null;
  brandColor: string | null;
  initial: string;
};

/** 쪽 하나와 전체 수 */
export type OrganizationPage = {
  items: OrganizationSummary[];
  totalCount: number;
};

/** 조직 상세(만들기 · 고치기 · 조회 응답). 쓰는 칸만 적는다. ancestors는 맨 위부터 바로 위 상위 조직까지 */
export type Organization = OrganizationSummary & {
  ancestors: OrganizationSummary[];
  /** true면 logoUrl은 상위 조직의 로고이고 이 조직에 저장한 로고는 없다 */
  logoInherited: boolean;
  verified: boolean;
};

/** 만들기 · 고치기 본문(고치기는 전체 바꾸기라 빠진 칸은 비워진다). logoUrl과 logoUploadId는 함께 보내지 않는다 */
export type OrganizationInput = {
  name: string;
  parentId: string | null;
  logoUrl?: string | null;
  logoUploadId?: string;
  brandColor: string | null;
  initial: string | null;
};
