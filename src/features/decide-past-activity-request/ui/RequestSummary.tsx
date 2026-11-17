import { Text } from '@dearby/design-system';
import { kindLabel } from '@/entities/program';
import type { PastActivityRequest } from '@/entities/past-activity-request';

/** 기간 글: 2024.03 ~ 2024.04, 끝이 없으면 진행 중 */
export const requestPeriod = ({ from, to }: PastActivityRequest) =>
  `${from.replace('-', '.')} ~ ${to ? to.replace('-', '.') : '진행 중'}`;

/** 조직 글: 고른 조직이 있으면 그 이름, 없으면 회원이 적은 글 */
export const requestOrganization = (request: PastActivityRequest) =>
  request.organization?.name ?? request.organizationName ?? '조직 없음';

/** 시트 위의 고른 요청 요약(요청한 회원 · 활동 이름 · 조직 · 종류 · 기간) */
export function RequestSummary({
  requests,
}: {
  requests: PastActivityRequest[];
}) {
  return (
    <ul
      aria-label="고른 요청"
      className="flex max-h-40 flex-col gap-2 overflow-y-auto rounded-md border border-border px-4 py-3 text-body"
    >
      {requests.map((request) => (
        <li key={request.id} className="flex flex-col">
          <span className="break-words font-semibold">{request.name}</span>
          <Text as="span" variant="caption" tone="muted">
            {[
              request.requester
                ? `${request.requester.name} @${request.requester.handle}`
                : '프로필 없음',
              requestOrganization(request),
              kindLabel(request.kind),
              requestPeriod(request),
            ].join(' · ')}
          </Text>
        </li>
      ))}
    </ul>
  );
}
