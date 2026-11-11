import type { ReportDomain, ReportReason } from '../model/types';

export const REPORT_DOMAINS: readonly ReportDomain[] = [
  {
    apiName: 'profiles',
    label: '프로필',
    targetPath: (handle) => `/users/${encodeURIComponent(handle)}`,
  },
];

export const REASON_LABEL: Record<ReportReason, string> = {
  IMPERSONATION: '사칭',
  SPAM: '스팸',
  INAPPROPRIATE: '부적절한 내용',
  OTHER: '기타',
};

/**
 * 웹의 공개 주소 안 대상 링크. NEXT_PUBLIC_WEB_ORIGIN(웹 주소, 끝 / 없이)이 비었거나 이 도메인에 대상 경로가 없으면 null이라 글자만 보인다.
 * 표시 이름은 신고 시점의 값이라 지금은 다른 사람의 것일 수 있다(report.md)
 */
export function reportTargetUrl(domain: ReportDomain, displayName: string) {
  const origin = process.env.NEXT_PUBLIC_WEB_ORIGIN?.replace(/\/$/, '');
  return origin && domain.targetPath
    ? `${origin}${domain.targetPath(displayName)}`
    : null;
}
