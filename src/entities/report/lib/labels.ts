import type { ReportDomain, ReportReason } from '../model/types';

const profilePath = (handle: string) => `/users/${encodeURIComponent(handle)}`;

/** 서버 신고 API "도메인"(report.md). 탭 순서 */
export const REPORT_DOMAINS: readonly ReportDomain[] = [
  {
    apiName: 'profiles',
    label: '프로필',
    targetLabel: '대상',
    targetPath: profilePath,
  },
  {
    // 팀 초대 · 합류 요청의 메시지(서버 #282). 표시 이름은 "보낸 사람의 핸들 · 팀 이름"(100자에서 자름)
    apiName: 'team-invitations',
    label: '팀 초대',
    targetLabel: '보낸 사람 · 팀',
    splitTarget: splitInvitationTarget,
    targetPath: profilePath,
    contentLabel: '보낸 메시지 (신고할 때의 사본)',
  },
];

/** "user3 · 알파 팀" → 보낸 사람 핸들과 팀 이름. 핸들에는 가운뎃점이 없어 첫 " · "에서 나눈다 */
export function splitInvitationTarget(displayName: string) {
  const at = displayName.indexOf(' · ');
  return at < 0
    ? { name: displayName, sub: null }
    : { name: displayName.slice(0, at), sub: displayName.slice(at + 3) };
}

export const REASON_LABEL: Record<ReportReason, string> = {
  IMPERSONATION: '사칭',
  SPAM: '스팸',
  INAPPROPRIATE: '부적절한 내용',
  OTHER: '기타',
};

/**
 * 웹의 공개 주소 안 대상 링크. NEXT_PUBLIC_WEB_ORIGIN(웹 주소, 끝 / 없이)이 비었거나 이 도메인에 대상 경로가 없으면 null이라 글자만 보인다.
 * 이름(프로필 · 보낸 사람의 핸들)은 신고 시점의 값이라 지금은 다른 사람의 것일 수 있다(report.md)
 */
export function reportTargetUrl(domain: ReportDomain, name: string) {
  const origin = process.env.NEXT_PUBLIC_WEB_ORIGIN?.replace(/\/$/, '');
  return origin && domain.targetPath
    ? `${origin}${domain.targetPath(name)}`
    : null;
}
