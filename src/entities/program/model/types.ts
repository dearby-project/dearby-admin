import type { OrganizationKind } from '@/entities/organization';

/** 종류(서버 프로그램 API "종류"). 모르는 값이 올 수 있어 화면은 글자로 넘어간다 */
export type ProgramKind =
  | 'BOOTCAMP'
  | 'CLUB'
  | 'CONTEST'
  | 'HACKATHON'
  | 'STUDY'
  | 'OTHER'
  | 'CONFERENCE'
  | 'MEETUP'
  | 'LECTURE'
  | 'WORKSHOP';

export type ProgramVisibility = 'PUBLIC' | 'LINK_ONLY';

/** 커버 · 로고(응답). 크기는 올린 쪽이 잰 픽셀 크기다 */
export type ProgramImage = { url: string; width: number; height: number };

/** 커버 · 로고(요청): 저장된 주소를 그대로, 또는 새로 올린 업로드 id */
export type ProgramImageInput =
  ProgramImage | { uploadId: string; width: number; height: number };

export type Tag = { id: string; name: string };

/**
 * 여는 조직(프로그램 응답의 organization). 조직 엔티티의 요약과 같은 칸이지만 이 응답 모양대로 따로 적는다.
 * 썸네일 칸 kind · homepageDomain은 서버 #176부터, autoIconUrl은 서버 로고 자동 받기부터 있다
 */
export type ProgramOrganization = {
  id: string;
  name: string;
  logoUrl: string | null;
  brandColor: string | null;
  initial: string;
  kind: OrganizationKind | null;
  homepageDomain: string | null;
  autoIconUrl: string | null;
  ancestors: { id: string; name: string }[];
};

/** 여는 쪽. 연 사람이 탈퇴했으면 null이다 */
export type ProgramHost = {
  type: 'ORGANIZATION' | 'USER';
  id: string | null;
  name: string;
  logoUrl: string | null;
  brandColor: string | null;
  initial: string;
  handle: string | null;
};

/** 프로그램(조회 · 만들기 · 고치기 응답, 목록의 항목). 쓰는 칸만 적는다 */
export type Program = {
  id: string;
  name: string;
  kind: ProgramKind;
  mode: 'PROGRAM' | 'EVENT';
  description: string | null;
  brandColor: string | null;
  cover: ProgramImage | null;
  logo: ProgramImage | null;
  websiteUrl: string | null;
  tags: Tag[];
  /** 사용자가 연 프로그램이면 null */
  organization: ProgramOrganization | null;
  activityCounts: { open: number; upcoming: number; closed: number };
  latestActivityDate: string | null;
  host: ProgramHost | null;
  visibility: ProgramVisibility;
  /** 운영자가 숨긴 시각(UTC ISO 8601). 숨기지 않았으면 null */
  hiddenAt: string | null;
  recommendedFor: string[];
  goodToKnow: string[];
  takeaways: string[];
};

export type ProgramPage = { items: Program[]; totalCount: number };

/**
 * 만들기 · 고치기 본문. 고치기는 전체 바꾸기라 빠진 칸은 비워진다(visibility만 빼면 그대로).
 * organizationId가 null이면 사용자가 연 프로그램이다(조직 프로그램과 서로 바꿀 수 없다)
 */
export type ProgramInput = {
  organizationId: string | null;
  name: string;
  kind: ProgramKind;
  description: string | null;
  brandColor: string | null;
  cover: ProgramImageInput | null;
  logo: ProgramImageInput | null;
  websiteUrl: string | null;
  tagIds: string[];
  visibility: ProgramVisibility;
  recommendedFor: string[];
  goodToKnow: string[];
  takeaways: string[];
};
