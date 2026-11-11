'use client';

import { useEffect } from 'react';
import { refreshSession } from '../api/session';

/** 처음 열 때 쿠키로 refresh해서 로그인 상태를 되찾는다. 앱 공급자에 한 번 둔다. */
export function SessionBootstrap() {
  useEffect(() => {
    void refreshSession();
  }, []);
  return null;
}
