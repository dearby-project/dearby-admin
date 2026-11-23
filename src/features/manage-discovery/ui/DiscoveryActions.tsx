'use client';

import { useMutation } from '@tanstack/react-query';
import { Button, Text, toast } from '@dearby/design-system';
import {
  collectionErrorMessage,
  releaseDiscoveryExclusion,
  requestDiscovery,
  useRefreshCollection,
} from '@/entities/collection';

/**
 * 다시 찾기: 누르면 찾기 대기가 되고 배치가 15초 안에 가져간다. 찾는 중이면 409 DISCOVERY_IN_PROGRESS,
 * 확인되지 않은 조직이면 409 ORGANIZATION_UNVERIFIED. 이미 대기면 그대로 받아 준다.
 * 오류는 단추 아래에 알리고, 409는 다른 곳에서 바뀐 것이라 상태를 다시 받는다
 */
export function RequestDiscoveryButton({
  organizationId,
  organizationName,
  disabled = false,
}: {
  organizationId: string;
  organizationName: string;
  disabled?: boolean;
}) {
  const refresh = useRefreshCollection();
  const request = useMutation({
    mutationFn: () => requestDiscovery(organizationId),
    onSuccess: async () => {
      await refresh();
      toast('다시 찾기를 요청했어요. 배치가 15초 안에 가져가요');
    },
    onError: () => void refresh(),
  });
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        variant="mint"
        disabled={request.isPending || disabled}
        aria-label={`${organizationName} 다시 찾기`}
        onClick={() => {
          request.reset();
          request.mutate();
        }}
      >
        {request.isPending ? '요청하는 중' : '다시 찾기'}
      </Button>
      {request.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {collectionErrorMessage(request.error, '찾기를 요청하지 못했어요')}
        </Text>
      )}
    </div>
  );
}

/** 제외 풀기: 표시만 바꾼다(다시 찾으려면 "다시 찾기"). 제외가 아니면 409 NOT_EXCLUDED */
export function ReleaseExclusionButton({
  organizationId,
  organizationName,
}: {
  organizationId: string;
  organizationName: string;
}) {
  const refresh = useRefreshCollection();
  const release = useMutation({
    mutationFn: () => releaseDiscoveryExclusion(organizationId),
    onSuccess: async () => {
      await refresh();
      toast('제외를 풀었어요');
    },
    onError: () => void refresh(),
  });
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        variant="outline"
        disabled={release.isPending}
        aria-label={`${organizationName} 제외 풀기`}
        onClick={() => {
          release.reset();
          release.mutate();
        }}
      >
        {release.isPending ? '푸는 중' : '제외 풀기'}
      </Button>
      {release.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {collectionErrorMessage(release.error, '제외를 풀지 못했어요')}
        </Text>
      )}
    </div>
  );
}
