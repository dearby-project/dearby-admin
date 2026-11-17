import type { ReactNode } from 'react';
import { ViewTransition } from 'react';

/**
 * 화면 이동의 전환(2026-11-17 사용자 결정: 전환은 플랫폼 기본 것, 웹은 View Transitions).
 * template은 이동마다 새로 그려져 이전 내용은 exit, 새 내용은 enter가 켜지고 브라우저 기본 교차 페이드가 돈다.
 * 왼쪽 메뉴는 layout 쪽이라 움직이지 않는다. 직접 만든 애니메이션은 없고 동작 줄이기면 디자인 시스템 styles.css가 끈다
 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="auto" exit="auto" default="none">
      {children}
    </ViewTransition>
  );
}
