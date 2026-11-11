import type { ProgramKind, ProgramVisibility } from '../model/types';

/** 종류의 화면 이름(서버 프로그램 API "종류"의 표, 필터 구성이 생기기 전까지) */
export const KIND_LABELS: Record<ProgramKind, string> = {
  BOOTCAMP: '부트캠프',
  CLUB: '동아리',
  CONTEST: '공모전',
  HACKATHON: '해커톤',
  STUDY: '스터디',
  OTHER: '기타',
  CONFERENCE: '컨퍼런스',
  MEETUP: '밋업',
  LECTURE: '강연',
  WORKSHOP: '워크숍',
};

/** 고르기 목록: 프로그램 · 이벤트 두 묶음(서버 mode) */
export const KIND_GROUPS: { label: string; kinds: ProgramKind[] }[] = [
  {
    label: '프로그램',
    kinds: ['BOOTCAMP', 'CLUB', 'CONTEST', 'HACKATHON', 'STUDY', 'OTHER'],
  },
  { label: '이벤트', kinds: ['CONFERENCE', 'MEETUP', 'LECTURE', 'WORKSHOP'] },
];

/** 모르는 종류는 받은 글자 그대로 */
export const kindLabel = (kind: string) =>
  KIND_LABELS[kind as ProgramKind] ?? kind;

export const VISIBILITY_LABELS: Record<ProgramVisibility, string> = {
  PUBLIC: '공개',
  LINK_ONLY: '링크 전용',
};
