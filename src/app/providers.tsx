'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Toaster } from '@dearby/design-system';
import { SessionBootstrap, useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';
import { ThemeSync } from '@/shared/lib';

// 4xx는 다시 불러도 같으니 바로 오류로 보이고, 연결 실패·5xx만 두 번 더 해 본다
const retry = (failures: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && failures < 2;

/**
 * 앱 전체 공급자: 서버 데이터(TanStack Query), 로그인 상태 되찾기, 화면 모드 동기화, 토스트(디자인 시스템 Toaster 하나).
 * QueryClient는 서버 요청끼리 나눠 쓰지 않게 컴포넌트 안에서 한 번만 만든다
 */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry } } }),
  );
  // 로그인한 사용자가 바뀌면(로그아웃 · 다른 계정으로 로그인) 앞 사람이 불러온 데이터를 모두 버린다
  useEffect(
    () =>
      useSession.subscribe((state, previous) => {
        if (state.user?.id !== previous.user?.id) queryClient.clear();
      }),
    [queryClient],
  );
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeSync />
      <SessionBootstrap />
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}
