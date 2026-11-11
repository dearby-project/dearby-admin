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
  verified: boolean;
};
