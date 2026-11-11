'use client';

import { Button, Text } from '@dearby/design-system';

/** 불러오지 못했을 때 안내 한 줄과 다시 시도 버튼 */
export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-3 py-6">
      <Text variant="body" role="alert">
        {message}
      </Text>
      <Button variant="mint" size="sm" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  );
}
