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
