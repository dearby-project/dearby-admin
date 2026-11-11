'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { apiPost } from '@/shared/api';
import { useIsDark } from '@/shared/lib';
import { APPLE_SERVICES_ID } from '../config';
import {
  appleRedirectUri,
  loadAppleId,
  type AppleSignInData,
} from '../lib/apple-id';

/**
 * 애플이 그리는 로그인 버튼(Apple JS 팝업, "Apple로 계속하기", 높이 40 캡슐). 애플 로고·글자 비율 규칙은 Apple JS가 지킨다.
 * 그릴 때 서버에서 nonce(10분, 한 번만)를 받아 init에 해시하지 않고 그대로 넣는다(docs/api/auth.md "애플").
 * 라이트는 검정, 다크는 흰 버튼이다. 실패한 뒤 다시 하려면 key를 바꿔 새로 그린다.
 */
export function AppleButton({
  onSignIn,
  onFailure,
  onUnavailable,
}: {
  onSignIn: (data: AppleSignInData, nonce: string) => void;
  /** 팝업이 실패를 알렸을 때의 오류 코드(닫거나 취소하면 popup_closed_by_user·user_cancelled_authorize) */
  onFailure: (code: string) => void;
  onUnavailable: (error: unknown) => void;
}) {
  const [nonce, setNonce] = useState<string | null>(null);
  const dark = useIsDark();
  const signedIn = useEffectEvent(onSignIn);
  const failed = useEffectEvent(onFailure);
  const unavailable = useEffectEvent(onUnavailable);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadAppleId(),
      apiPost<{ nonce: string }>('/v1/auth/apple/nonce'),
    ])
      .then(([appleId, issued]) => {
        if (!active) return;
        appleId.auth.init({
          clientId: APPLE_SERVICES_ID,
          scope: 'name email',
          redirectURI: appleRedirectUri(),
          nonce: issued.nonce,
          usePopup: true,
        });
        setNonce(issued.nonce);
      })
      .catch((error: unknown) => {
        if (active) unavailable(error);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!nonce) return;
    // 성공 자료는 문서 예시처럼 detail.data에 올 때도, detail에 바로 올 때도 있다(운영에서 뒤쪽을 확인, #77)
    const success = (event: Event) => {
      const detail = (
        event as CustomEvent<AppleSignInData | { data: AppleSignInData }>
      ).detail;
      signedIn('data' in detail ? detail.data : detail, nonce);
    };
    const failure = (event: Event) => {
      const error = (
        event as CustomEvent<{ error?: string | { error?: string } }>
      ).detail?.error;
      failed((typeof error === 'string' ? error : error?.error) ?? 'unknown');
    };
    document.addEventListener('AppleIDSignInOnSuccess', success);
    document.addEventListener('AppleIDSignInOnFailure', failure);
    return () => {
      document.removeEventListener('AppleIDSignInOnSuccess', success);
      document.removeEventListener('AppleIDSignInOnFailure', failure);
    };
  }, [nonce]);

  // Apple JS는 #appleid-signin의 data- 속성대로 버튼을 그린다. init 뒤에 두고, 색이 바뀌면 다시 그린다
  useEffect(() => {
    if (nonce) window.AppleID?.auth.renderButton();
  }, [nonce, dark]);

  return nonce ? (
    <div
      id="appleid-signin"
      data-mode="center-align"
      data-type="continue"
      data-color={dark ? 'white' : 'black'}
      data-border="false"
      data-border-radius="50"
      data-height="40"
      className="h-10 w-full cursor-pointer"
    />
  ) : (
    <div className="h-10 w-full" />
  );
}
