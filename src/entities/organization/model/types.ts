/** 조직 종류(서버 kind). 모르면 null */
export type OrganizationKind = 'SCHOOL' | 'COMPANY' | 'GOVERNMENT' | 'CLUB';

/** 학교 갈래(목록 조건 schoolCategory). 대학교 갈래는 세부 종류 UNIVERSITY보다 넓다(전문대학 · 대학원대학 · 학교 안의 단위까지) */
export type SchoolCategory =
  'HIGHER_EDUCATION' | 'HIGH' | 'MIDDLE' | 'ELEMENTARY' | 'OTHER';

/** 학교 세부 종류 */
export type SchoolKind =
  | 'ELEMENTARY'
  | 'MIDDLE'
  | 'HIGH'
  | 'SPECIAL'
  | 'UNIVERSITY'
  | 'JUNIOR_COLLEGE'
  | 'CYBER_UNIVERSITY'
  | 'GRADUATE_SCHOOL'
  | 'SCIENCE_TECH_INSTITUTE'
  | 'MILITARY_POLICE_ACADEMY'
  | 'OTHER';

export type SchoolEstablishment = 'NATIONAL' | 'PUBLIC' | 'PRIVATE';

/** 학교 안의 단위. null은 모름(학교 본체로 본다) */
export type SchoolUnit =
  'INSTITUTION' | 'COLLEGE' | 'GRADUATE_SCHOOL' | 'DEPARTMENT';

/** 학교 세부. 칸마다 null이어도 된다. kind · establishment · hasMedicalSchool은 학교 본체에만 둔다 */
export type School = {
  kind: SchoolKind | null;
  establishment: SchoolEstablishment | null;
  hasMedicalSchool: boolean | null;
  unit: SchoolUnit | null;
};

export type IdentifierSource =
  | 'DART_CORP_CODE'
  | 'CORPORATE_REGISTRATION_NUMBER'
  | 'BUSINESS_REGISTRATION_NUMBER'
  | 'MOE_SCHOOL_CODE'
  | 'NEIS_SCHOOL_CODE'
  | 'SCHOOL_LOCATION_ID'
  | 'AGENCY_CODE'
  | 'FTC_BUSINESS_GROUP_CODE';

/** 식별 번호: 출처마다 하나, 출처 × 값은 한 조직만 가진다 */
export type Identifier = { source: IdentifierSource; value: string };

export type DesignationKind =
  | 'CROSS_SHAREHOLDING_RESTRICTED_GROUP'
  | 'DISCLOSURE_GROUP'
  | 'BUSINESS_GROUP_AFFILIATE'
  | 'LISTED_KOSPI'
  | 'LISTED_KOSDAQ'
  | 'LISTED_KONEX'
  | 'VENTURE'
  | 'UNICORN'
  | 'PRE_UNICORN'
  | 'BABY_UNICORN';

/** 연도별 표시: 조직 × 종류 × 연도마다 하나 */
export type Designation = {
  kind: DesignationKind;
  year: number;
  sourceUrl: string | null;
};

export type Address = { road: string | null; lot: string | null };
export type Coordinates = { latitude: number; longitude: number };

/** 조직 요약(목록의 items). 미확인 조직은 상위 조직 · 로고 · 색이 없고 첫 글자는 이름에서 온다 */
export type OrganizationSummary = {
  id: string;
  name: string;
  logoUrl: string | null;
  brandColor: string | null;
  initial: string;
  kind: OrganizationKind | null;
  homepageDomain: string | null;
  /** 홈페이지에서 자동으로 받은 정사각 아이콘(없으면 상위 조직의 것, 서버 "로고 자동 받기") */
  autoIconUrl?: string | null;
  /** 최상위부터 바로 위 상위 조직까지의 이름(최상위면 빈 목록) */
  ancestorNames: string[];
  /** 지역("서울 중랑구" · "경기 수원시" · "세종"). 주소가 없으면 null이고 이전 서버는 칸이 없다. 같은 이름의 조직을 가르는 둘째 줄에 쓴다 */
  region?: string | null;
};

/** 목록 항목(목록과 하위 조직 목록의 items). 요약에 하위 조직 수와 기업집단 여부가 더해진다(ancestors에는 없다) */
export type OrganizationListItem = OrganizationSummary & {
  /** 확인된 바로 아래 하위 조직 수 */
  childCount: number;
  /** 공정위 기업집단(식별 번호 FTC_BUSINESS_GROUP_CODE가 있는 조직) */
  isBusinessGroup: boolean;
};

/** 고르기에서 고른 조직. 목록에서 고르면 기업집단 여부가 있고, 상세의 상위 사슬에서 온 처음 값에는 없다 */
export type OrganizationChoice = OrganizationSummary & {
  isBusinessGroup?: boolean;
};

/** 쪽 하나와 전체 수 */
export type OrganizationPage = {
  items: OrganizationListItem[];
  totalCount: number;
};

/** 목록 갈래 조건. schoolCategory를 주면 학교만 나오고, topLevel은 상위 조직이 없는 조직만 준다 */
export type OrganizationFilter = {
  kind?: OrganizationKind;
  schoolCategory?: SchoolCategory;
  topLevel?: boolean;
};

/** 조직 상세(만들기 · 고치기 · 조회 응답). 쓰는 칸만 적는다. ancestors는 맨 위부터 바로 위 상위 조직까지 */
export type Organization = OrganizationSummary & {
  ancestors: OrganizationSummary[];
  /** true면 logoUrl은 상위 조직의 로고이고 이 조직에 저장한 로고는 없다 */
  logoInherited: boolean;
  verified: boolean;
  school: School | null;
  address: Address | null;
  coordinates: Coordinates | null;
  identifiers: Identifier[];
  designations: Designation[];
};

/**
 * 만들기 · 고치기 본문. 이름 · 상위 조직 · 로고 · 색 · 첫 글자는 전체 바꾸기라 빠진 칸이 비워지지만,
 * 아래 칸(kind부터)은 빠지면 그대로 두고 null이면 비운다(identifiers · designations는 null이나 빈 목록이 모두 지움).
 * 그래서 사용자가 바꾼 칸만 담는다. logoUrl과 logoUploadId는 함께 보내지 않는다
 */
export type OrganizationInput = {
  name: string;
  parentId: string | null;
  logoUrl?: string | null;
  logoUploadId?: string;
  brandColor: string | null;
  initial: string | null;
  kind?: OrganizationKind | null;
  school?: School | null;
  homepageDomain?: string | null;
  address?: Address | null;
  coordinates?: Coordinates | null;
  identifiers?: Identifier[] | null;
  designations?: Designation[] | null;
};
