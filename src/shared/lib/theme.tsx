'use client';

import { useEffect } from 'react';

// 화면 모드는 시스템 설정(prefers-color-scheme)만 따른다. 고르는 곳은 두지 않는다(운영자 도구라 설정 화면이 없다).
// 다크는 문서 루트의 .dk 하나로 그린다(디자인 시스템 규칙)
const DARK = '(prefers-color-scheme: dark)';

// 첫 그림 전에 .dk를 붙여 새로 고칠 때 밝은 화면이 비치지 않게 한다
const script = `if(matchMedia("${DARK}").matches)document.documentElement.classList.add("dk")`;

/** 루트 레이아웃 <head>에 둔다 */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}

/** 시스템 설정이 바뀌면 바로 따라간다. 앱 공급자에 하나 둔다 */
export function ThemeSync() {
  useEffect(() => {
    const media = matchMedia(DARK);
    const apply = () =>
      document.documentElement.classList.toggle('dk', media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, []);
  return null;
}
