import { useSyncExternalStore } from 'react';

// 다크로 보이는지는 문서 루트의 .dk 하나로 정한다(디자인 시스템 규칙). 누가 바꾸든 그 클래스를 지켜본다
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  return () => observer.disconnect();
}

/** 지금 화면이 다크로 그려지는지(<html class="dk">). 서버가 그릴 때는 false다. */
export function useIsDark() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains('dk'),
    () => false,
  );
}
