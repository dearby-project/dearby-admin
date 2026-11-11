'use client';

import { useEffect } from 'react';
import { DARK_QUERY } from './theme-script';

/** 시스템 설정이 바뀌면 바로 따라간다(문서 루트의 .dk). 앱 공급자에 하나 둔다 */
export function ThemeSync() {
  useEffect(() => {
    const media = matchMedia(DARK_QUERY);
    const apply = () =>
      document.documentElement.classList.toggle('dk', media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, []);
  return null;
}
