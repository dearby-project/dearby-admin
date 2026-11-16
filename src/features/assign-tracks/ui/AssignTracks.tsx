'use client';

import { useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, Text, toast } from '@dearby/design-system';
import { TRACK_GROUP_MODE_LABELS, type Activity } from '@/entities/activity';
import {
  participationErrorMessage,
  updateParticipantTracks,
  useRefreshParticipants,
} from '@/entities/participant';
import { OptionSelect, Section } from '@/shared/ui';
import { assignedTrackIds, currentPicks } from '../lib/body';

/**
 * 신청자의 트랙(서버 "호스트가 구분 정하기"): 구분마다 지금 항목을 보이고, 호스트가 배정하는 구분(ASSIGN)은 고른다.
 * 저장은 통째로 바꾸기라 지원할 때 고른 항목은 받은 그대로 다시 보낸다(lib/body)
 */
export function AssignTracks({
  activity,
  userId,
  trackIds,
}: {
  activity: Activity;
  userId: string;
  trackIds: string[];
}) {
  const id = useId();
  const [picks, setPicks] = useState(() => currentPicks(activity, trackIds));
  const initial = currentPicks(activity, trackIds);
  const changed = Object.keys(picks).some((key) => picks[key] !== initial[key]);
  const refresh = useRefreshParticipants(activity.id);
  const save = useMutation({
    mutationFn: () =>
      updateParticipantTracks(
        activity.id,
        userId,
        assignedTrackIds(activity, trackIds, picks),
      ),
    onSuccess: async () => {
      await refresh();
      toast('트랙을 배정했어요');
    },
    onError: () => void refresh(),
  });
  const groups = activity.trackGroups.filter(
    (group) => group.id && group.tracks.length > 0,
  );
  const ids = new Set(trackIds);
  const hasAssign = groups.some((group) => group.mode === 'ASSIGN');

  return (
    <Section title="트랙">
      {groups.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          이 활동에는 구분이 없어요
        </Text>
      ) : (
        <dl className="grid grid-cols-[max-content_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-1 text-body">
          {groups.map((group) => {
            const mode = group.mode ?? 'APPLY';
            const current = group.tracks.find((t) => t.id && ids.has(t.id));
            return (
              <div key={group.id} className="contents">
                <dt id={`${id}-${group.id}`} className="flex flex-col">
                  <span>{group.name}</span>
                  <Text variant="caption" tone="muted">
                    {TRACK_GROUP_MODE_LABELS[mode]}
                  </Text>
                </dt>
                <dd className="min-w-0">
                  {mode === 'ASSIGN' ? (
                    <div className="max-w-xs">
                      <OptionSelect
                        label={`${group.name} 배정`}
                        value={picks[group.id!] ?? ''}
                        noneLabel="배정 안 함"
                        options={group.tracks.flatMap((track) =>
                          track.id
                            ? [{ value: track.id, label: track.name }]
                            : [],
                        )}
                        onChange={(value) =>
                          setPicks((prev) => ({ ...prev, [group.id!]: value }))
                        }
                      />
                    </div>
                  ) : mode === 'PICK' ? (
                    <Text variant="body" tone="muted">
                      참가자가 시간표에서 골라 담아요
                    </Text>
                  ) : (
                    (current?.name ?? (
                      <Text variant="body" tone="muted">
                        고르지 않음
                      </Text>
                    ))
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      {hasAssign ? (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {save.isError && (
            <Text
              variant="caption"
              tone="destructive"
              role="alert"
              className="mr-auto"
            >
              {participationErrorMessage(
                save.error,
                '배정하지 못했어요. 다시 시도해 주세요',
              )}
            </Text>
          )}
          <Button
            type="button"
            aria-disabled={!changed || save.isPending}
            className="aria-disabled:opacity-50"
            onClick={() => changed && !save.isPending && save.mutate()}
          >
            배정 저장
          </Button>
        </div>
      ) : (
        groups.length > 0 && (
          <Text variant="caption" tone="muted" className="px-1">
            호스트가 배정하는 구분이 없어요. 구분의 방식은 활동 편집에서 바꿔요
          </Text>
        )
      )}
    </Section>
  );
}
