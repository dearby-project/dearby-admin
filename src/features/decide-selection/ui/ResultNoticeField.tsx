'use client';

import { useMutation } from '@tanstack/react-query';
import { Segmented, Text, toast } from '@dearby/design-system';
import {
  participationErrorMessage,
  RESULT_NOTICE_LABELS,
  useUpdateResultNotice,
  type ResultNotice,
} from '@/entities/participant';

const NOTICES = ['IMMEDIATE', 'BATCH'] as const satisfies ResultNotice[];
const TO: Record<ResultNotice, string> = {
  IMMEDIATE: '바로 알림으로',
  BATCH: '한꺼번에 발표로',
};

/** 결과를 알리는 방식 고르기(계약 "결과를 알리는 방식"). 고르면 바로 저장한다 */
export function ResultNoticeField({
  activityId,
  value,
}: {
  activityId: string;
  value: ResultNotice;
}) {
  const update = useUpdateResultNotice(activityId);
  const change = useMutation({
    mutationFn: update,
    onSuccess: (settings) =>
      toast(`결과를 알리는 방식을 ${TO[settings.resultNotice]} 바꿨어요`),
  });
  const shown = change.isPending ? (change.variables ?? value) : value;
  return (
    <div className="flex flex-col gap-2">
      <Segmented
        label="결과를 알리는 방식"
        items={NOTICES}
        value={shown}
        labels={RESULT_NOTICE_LABELS}
        className="max-w-sm"
        onChange={(next) => {
          if (next !== value && !change.isPending) change.mutate(next);
        }}
      />
      <Text variant="caption" tone="muted" className="px-1">
        {shown === 'IMMEDIATE'
          ? '통과 · 탈락을 표시하는 즉시 발표되고 지원자에게 알려요. 밋업 · 스터디처럼 단계가 하나인 활동에 맞아요'
          : '표시는 지원자에게 보이지 않고 얼마든지 바꿀 수 있어요. "발표하기"를 누르면 한꺼번에 반영하고 알려요'}
      </Text>
      {change.isError && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="px-1"
        >
          {participationErrorMessage(
            change.error,
            '방식을 바꾸지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
    </div>
  );
}
