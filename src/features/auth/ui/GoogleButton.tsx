'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { apiPost } from '@/shared/api';
import { loadGoogleId, useIsDark, type GoogleId } from '@/shared/lib';
import { GOOGLE_CLIENT_ID } from '../config';

export type GoogleCredential = { idToken: string; nonce: string };

/**
 * 구글이 그리는 로그인 버튼(GIS 팝업, 높이 40, 구글 브랜드 규칙을 GIS가 지킨다).
 * 그릴 때 서버에서 nonce(10분, 한 번만)를 받아 initialize에 넣는다(서버 docs/api/auth.md "구글").
 * 웹과 달리 One Tap은 두지 않는다. 실패한 뒤 다시 하려면 key를 바꿔 새 nonce로 새로 그린다
 */
export function GoogleButton({
  onCredential,
  onUnavailable,
}: {
  onCredential: (credential: GoogleCredential) => void;
  onUnavailable: (error: unknown) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<GoogleId | null>(null);
  const dark = useIsDark();
  const received = useEffectEvent(onCredential);
  const unavailable = useEffectEvent(onUnavailable);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadGoogleId(),
      apiPost<{ nonce: string }>('/v1/auth/google/nonce'),
    ])
      .then(([google, { nonce }]) => {
        if (!active) return;
        // initialize는 페이지에 하나다. 버튼이 하나뿐이라 그릴 때마다 이 nonce로 다시 둔다
        google.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce,
          ux_mode: 'popup',
          auto_select: false,
          callback: ({ credential }) =>
            received({ idToken: credential, nonce }),
        });
        setId(google);
      })
      .catch((error: unknown) => {
        if (active) unavailable(error);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const parent = parentRef.current;
    if (!id || !parent) return;
    parent.replaceChildren();
    id.renderButton(parent, {
      type: 'standard',
      theme: dark ? 'filled_black' : 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'pill',
      logo_alignment: 'center',
      locale: 'ko',
      width: Math.min(400, parent.offsetWidth),
    });
  }, [id, dark]);

  // GIS 버튼 iframe 안은 light라, 다크 페이지의 color-scheme을 물려받으면 브라우저가 iframe 뒤를 흰 바탕으로 칠한다(웹 #15). 이 자리만 light로 둔다
  return (
    <div
      ref={parentRef}
      className="flex h-10 w-full justify-center scheme-light"
    />
  );
}
