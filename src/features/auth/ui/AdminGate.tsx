'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Text, Wordmark } from '@dearby/design-system';
import { isAdmin, signOut, useMe, useSession } from '@/entities/session';
import { ApiError, errorMessage } from '@/shared/api';
import { LoadingRegion } from '@/shared/ui';
import { LoginOptions } from './LoginOptions';

/**
 * 운영자만 children(셸과 화면)을 본다. 로그인하지 않았으면 로그인 버튼만, 로그인했지만
 * GET /v1/users/me의 roles에 ADMIN이 없으면 "운영자만 들어올 수 있어요"와 로그아웃만 그린다.
 * 판정이 끝나기 전에는 children을 그리지 않아 화면의 API 요청도 나가지 않는다.
 * 화면 편의일 뿐이고 실제로 막는 것은 서버의 401 · 403이다(README "운영자 판정")
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const status = useSession((state) => state.status);
  const me = useMe();
  const queryClient = useQueryClient();
  // 운영자가 아니게 되면(역할이 빠짐) 앞서 불러온 운영자 데이터를 메모리에서도 버린다
  const blocked = me.data !== undefined && !isAdmin(me.data);
  useEffect(() => {
    if (blocked)
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
  }, [blocked, queryClient]);

  if (status === 'signedOut')
    return (
      <GateScreen title="Dearby 운영">
        <LoginOptions />
      </GateScreen>
    );
  if (status === 'loading' || me.isPending)
    return (
      <LoadingRegion loading className="min-h-dvh">
        {null}
      </LoadingRegion>
    );
  // 운영자 역할만 있고 USER 역할이 없는 계정은 /v1/users/me가 403이다. 운영자 화면을 쓸 수 없으니 막힌 화면과 같다
  const forbidden = me.error instanceof ApiError && me.error.status === 403;
  // 다시 읽다 실패한 것(창으로 돌아왔을 때 연결 실패 등)은 앞서 받은 역할로 화면을 그대로 둔다. 열려 있는 시트의 입력이 사라지지 않게
  if (me.isError && me.data === undefined && !forbidden)
    return (
      <GateScreen title="계정을 확인하지 못했어요">
        <Text variant="body" tone="muted" className="text-center">
          {errorMessage(me.error, '잠시 뒤 다시 시도해 주세요')}
        </Text>
        <Button variant="mint" block onClick={() => void me.refetch()}>
          다시 시도
        </Button>
        <SignOutButton />
      </GateScreen>
    );
  if (forbidden || !me.data || !isAdmin(me.data))
    return (
      <GateScreen title="운영자만 들어올 수 있어요">
        <Text variant="body" tone="muted" className="text-center">
          운영자 역할이 있는 계정으로 다시 로그인해 주세요
        </Text>
        <SignOutButton />
      </GateScreen>
    );
  return children;
}

/** 가운데 한 열: 글자 로고 · 제목 · 내용 */
function GateScreen({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="flex w-full max-w-[360px] flex-col items-center gap-6">
        <Wordmark variant="large" height={56} />
        <Text variant="section" as="h1" className="text-center">
          {title}
        </Text>
        <div className="flex w-full flex-col gap-3">{children}</div>
      </div>
    </main>
  );
}

/** 로그아웃 버튼. 셸의 메뉴 아래와 막힌 화면이 함께 쓴다 */
export function SignOutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      block
      className={className}
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void signOut().finally(() => setBusy(false));
      }}
    >
      로그아웃
    </Button>
  );
}
