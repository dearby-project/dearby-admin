import type {
  DesignationKind,
  IdentifierSource,
  OrganizationKind,
  SchoolCategory,
  SchoolEstablishment,
  SchoolKind,
  SchoolUnit,
} from '../model/types';

// 서버 고정 목록의 화면 이름(docs/api/organization.md "종류 · 식별 번호 · 주소 · 연도별 표시")

export const KIND_LABELS: Record<OrganizationKind, string> = {
  SCHOOL: '학교',
  COMPANY: '회사',
  GOVERNMENT: '정부기관',
  CLUB: '연합동아리',
};

export const SCHOOL_CATEGORY_LABELS: Record<SchoolCategory, string> = {
  HIGHER_EDUCATION: '대학교',
  HIGH: '고등학교',
  MIDDLE: '중학교',
  ELEMENTARY: '초등학교',
  // 좁은 화면 칩에는 학교 아래라는 들여쓰기가 없어 "기타"만으로는 무엇의 기타인지 모른다
  OTHER: '기타 학교',
};

export const SCHOOL_KIND_LABELS: Record<SchoolKind, string> = {
  ELEMENTARY: '초등학교',
  MIDDLE: '중학교',
  HIGH: '고등학교',
  SPECIAL: '특수학교',
  UNIVERSITY: '대학교',
  JUNIOR_COLLEGE: '전문대학',
  CYBER_UNIVERSITY: '사이버대학',
  GRADUATE_SCHOOL: '대학원대학',
  SCIENCE_TECH_INSTITUTE: '과학기술원',
  MILITARY_POLICE_ACADEMY: '군 · 경찰 대학',
  OTHER: '기타',
};

export const ESTABLISHMENT_LABELS: Record<SchoolEstablishment, string> = {
  NATIONAL: '국립',
  PUBLIC: '공립',
  PRIVATE: '사립',
};

export const SCHOOL_UNIT_LABELS: Record<SchoolUnit, string> = {
  INSTITUTION: '학교 본체',
  COLLEGE: '단과대학',
  GRADUATE_SCHOOL: '대학원',
  DEPARTMENT: '학과 · 학부',
};

export const IDENTIFIER_LABELS: Record<IdentifierSource, string> = {
  DART_CORP_CODE: 'OpenDART 고유번호',
  CORPORATE_REGISTRATION_NUMBER: '법인등록번호',
  BUSINESS_REGISTRATION_NUMBER: '사업자등록번호',
  MOE_SCHOOL_CODE: '교육부 학교코드',
  NEIS_SCHOOL_CODE: 'NEIS 학교코드',
  SCHOOL_LOCATION_ID: '학교 위치 ID',
  AGENCY_CODE: '기관코드',
  FTC_BUSINESS_GROUP_CODE: '공정위 기업집단 코드',
};

export const DESIGNATION_LABELS: Record<DesignationKind, string> = {
  CROSS_SHAREHOLDING_RESTRICTED_GROUP: '상호출자제한기업집단',
  DISCLOSURE_GROUP: '공시대상기업집단',
  BUSINESS_GROUP_AFFILIATE: '기업집단 소속회사',
  LISTED_KOSPI: '코스피 상장',
  LISTED_KOSDAQ: '코스닥 상장',
  LISTED_KONEX: '코넥스 상장',
  VENTURE: '벤처기업',
  UNICORN: '유니콘',
  PRE_UNICORN: '예비유니콘',
  BABY_UNICORN: '아기유니콘',
};

/** 객체의 키를 선택지로(서버 목록 순서 그대로) */
export const optionsOf = <K extends string>(labels: Record<K, string>) =>
  (Object.keys(labels) as K[]).map((value) => ({
    value,
    label: labels[value],
  }));

/** 상위 이름 사슬 + 이름: "서울대학교 › 공과대학 › 컴퓨터공학부" */
export const chainLabel = (ancestorNames: string[], name: string) =>
  [...ancestorNames, name].join(' › ');
