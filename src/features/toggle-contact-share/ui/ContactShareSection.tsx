'use client';

import { useMutation } from '@tanstack/react-query';
import { Skeleton, Switch, Text, toast } from '@dearby/design-system';
import { useContactShare, useUpdateContactShare } from '@/entities/activity';
import { errorMessage } from '@/shared/api';
import { LoadError, Section } from '@/shared/ui';

/** "2027년 4월 10일" */
const dateText = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
};

/**
 * 참가자 목록에서 연락처 공유(활동 편집 안의 절, 서버 참가자 목록에서 공유 API "호스트의 켜기"). 기본은 꺼짐이고
 * 활동 본문과 따로 된 주소라 스위치를 바꾸면 바로 저장된다. 참가자는 켠 활동에서만 본인이 켜서 목록에 보인다
 */
export function ContactShareSection({ activityId }: { activityId: string }) {
  const share = useContactShare(activityId);
  const update = useUpdateContactShare(activityId);
  const toggle = useMutation({
    mutationFn: (enabled: boolean) => update(enabled),
    onSuccess: ({ enabled }) =>
      toast(enabled ? '연락처 공유를 켰어요' : '연락처 공유를 껐어요'),
  });
  const data = share.data;
  return (
    <Section title="참가자 목록에서 연락처 공유">
      {share.isError ? (
        <LoadError
          message={errorMessage(share.error, '공유 설정을 불러오지 못했어요')}
          onRetry={() => void share.refetch()}
        />
      ) : !data ? (
        <Skeleton className="h-8 w-full" />
      ) : (
        <>
          <label className="flex items-center gap-3 px-1 text-body">
            <Switch
              checked={toggle.isPending ? toggle.variables : data.enabled}
              disabled={toggle.isPending}
              onCheckedChange={(enabled) => toggle.mutate(enabled)}
            />
            확정된 참가자끼리 연락처 공유 쓰기
          </label>
          <Text variant="caption" tone="muted" className="px-1">
            켜면 확정된 참가자가 본인이 켰을 때만 서로 켠 사람끼리 목록에
            보여요. 끄면 목록이 닫히고, 참가자가 켠 기록은 남아 다시 켜면
            그대로예요. 바꾸면 바로 저장돼요(활동 저장과 따로)
          </Text>
          <Text variant="caption" tone="muted" className="px-1">
            {data.closesOn
              ? `${dateText(data.closesOn)}부터 목록이 닫혀요(활동이 끝나고 30일 뒤)`
              : '활동이 끝나는 날을 몰라 목록을 닫지 않아요'}
          </Text>
          {toggle.isError && (
            <Text
              variant="caption"
              tone="destructive"
              role="alert"
              className="px-1"
            >
              {errorMessage(toggle.error, '바꾸지 못했어요')}
            </Text>
          )}
        </>
      )}
    </Section>
  );
}
