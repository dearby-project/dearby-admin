'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Text } from '@dearby/design-system';
import { completeDiscordSignIn, type RedirectResult } from '@/features/auth';

/**
 * 디스코드 화면에서 돌아오는 페이지(웹과 같은 흐름). 로그인을 마치면 떠났던 화면으로 가고,
 * 실패하면 안내와 돌아가기 버튼을 보인다. 운영자인지는 돌아간 화면의 AdminGate가 본다
 */
export function DiscordCallbackPage() {
  const router = useRouter();
  const [result, setResult] = useState<RedirectResult | null>(null);

  useEffect(() => {
    let active = true;
    void completeDiscordSignIn().then((done) => {
      if (!active) return;
      if (done.ok) {
        router.replace(done.returnTo);
        return;
      }
      history.replaceState(null, '', location.pathname); // 다 쓴 code를 주소에서 지운다
      setResult(done);
    });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="flex w-full max-w-[360px] flex-col gap-4 text-center">
        {!result && (
          <Text variant="body" tone="muted" role="status">
            디스코드 계정을 확인하는 중이에요
          </Text>
        )}
        {result && !result.ok && (
          <>
            <Text variant="body" role="alert">
              {result.message}
            </Text>
            <Button
              variant="mint"
              block
              onClick={() => router.replace(result.returnTo)}
            >
              돌아가기
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
