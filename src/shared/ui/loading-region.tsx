'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * 불러오는 영역(디자인 시스템 README "컴포넌트"의 화면 읽기 안내): 불러오는 동안 aria-busy를 달고,
 * 영역 밖의 화면에 안 보이는 role="status" 글자를 "불러오는 중"으로 채웠다가 다 불러오면 비운다(영역마다 하나).
 * 알림 영역은 글자가 바뀌기 전에 DOM에 있어야 읽히므로(MDN "ARIA live regions") 처음에는 비운 채로 그리고,
 * 그린 뒤에 글자를 채운다. 화면이 처음부터 불러오는 중이어도 글자가 든 채로 새로 붙지 않게 하려는 것이다.
 */
export function LoadingRegion({
  loading,
  className,
  children,
}: {
  loading: boolean;
  className?: string;
  children: ReactNode;
}) {
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (status.current)
      status.current.textContent = loading ? '불러오는 중' : '';
  }, [loading]);
  return (
    <>
      <p ref={status} role="status" className="sr-only" />
      <div aria-busy={loading || undefined} className={className}>
        {children}
      </div>
    </>
  );
}
