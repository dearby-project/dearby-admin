'use client';

import { useState, type ReactNode } from 'react';
import { Button, Text } from '@dearby/design-system';
import { signIn } from '@/entities/session';
import {
  APPLE_SERVICES_ID,
  DISCORD_CLIENT_ID,
  GOOGLE_CLIENT_ID,
} from '../config';
import {
  appleCredential,
  isAppleCancel,
  type AppleSignInData,
} from '../lib/apple-id';
import { startDiscordSignIn } from '../model/discord';
import { isProviderDisabled, signInErrorMessage } from '../model/errors';
import { AppleButton } from './AppleButton';
import { GoogleButton, type GoogleCredential } from './GoogleButton';

type Provider = 'apple' | 'google' | 'discord';

// 버튼 순서 · 문구 · 크기는 웹 로그인 시트와 같다. 모두 높이 40 캡슐이고 같은 폭이다.
// 애플 · 구글 버튼은 각 회사 스크립트가 그리고, 디스코드만 직접 그린다
const ORDER: readonly Provider[] = ['apple', 'google', 'discord'];
const CLIENT_IDS: Record<Provider, string> = {
  apple: APPLE_SERVICES_ID,
  google: GOOGLE_CLIENT_ID,
  discord: DISCORD_CLIENT_ID,
};
// 블러플 바탕에 흰 디스코드 로고(디자인 시스템 "서비스 로고" 디스코드: 로그인 버튼)
const discordButton =
  'h-10 w-full rounded-full bg-[#5865F2] px-4 text-white [--logo-color:#fff] [&_svg]:size-[18px]';

// 클라이언트 id가 없는 제공자는 처음부터 뺀다
const CONFIGURED = ORDER.filter((p) => CLIENT_IDS[p]);

/**
 * 애플 · 구글 · 디스코드 로그인 버튼. 꺼진 제공자(id 없음, 서버 503 PROVIDER_DISABLED)는 숨긴다.
 * 로그인하면 세션이 바뀌고 AdminGate가 운영자인지 본다
 */
export function LoginOptions() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 서버가 꺼 둔 제공자(503 PROVIDER_DISABLED)
  const [hidden, setHidden] = useState<ReadonlySet<Provider>>(new Set());
  // nonce는 한 번만 쓰므로 실패하면 버튼을 새로 그려 새 nonce를 받는다
  const [retry, setRetry] = useState({ apple: 0, google: 0 });

  const hide = (provider: Provider) =>
    setHidden((prev) => new Set(prev).add(provider));
  const unavailable = (provider: Provider, e: unknown) => {
    hide(provider);
    if (!isProviderDisabled(e)) setError('로그인 버튼을 불러오지 못했어요');
  };

  const exchange = async (provider: 'apple' | 'google', body: object) => {
    setBusy(true);
    setError(null);
    try {
      await signIn(provider, body);
    } catch (e) {
      if (isProviderDisabled(e)) hide(provider);
      else setError(signInErrorMessage(e));
      setRetry((prev) => ({ ...prev, [provider]: prev[provider] + 1 }));
    } finally {
      setBusy(false);
    }
  };

  const onApple = (data: AppleSignInData, nonce: string) =>
    exchange('apple', appleCredential(data, nonce));
  const onGoogle = (credential: GoogleCredential) =>
    exchange('google', credential);

  const onAppleFailure = (code: string) => {
    if (!isAppleCancel(code))
      setError('로그인하지 못했어요. 다시 시도해 주세요');
  };

  // 성공하면 디스코드 화면으로 떠난다. 떠나지 못하면(안전하지 않은 주소라 crypto.subtle이 없을 때 등) 안내한다
  const goDiscord = async () => {
    setBusy(true);
    setError(null);
    try {
      await startDiscordSignIn();
    } catch (e) {
      setBusy(false);
      setError(signInErrorMessage(e));
    }
  };

  const shown = CONFIGURED.filter((p) => !hidden.has(p));
  const buttons: Record<Provider, ReactNode> = {
    apple: (
      <AppleButton
        key={`apple-${retry.apple}`}
        onSignIn={onApple}
        onFailure={onAppleFailure}
        onUnavailable={(e) => unavailable('apple', e)}
      />
    ),
    google: (
      <GoogleButton
        key={`google-${retry.google}`}
        onCredential={onGoogle}
        onUnavailable={(e) => unavailable('google', e)}
      />
    ),
    discord: (
      <Button
        key="discord"
        variant="plain"
        disabled={busy}
        onClick={goDiscord}
        icon="discord"
        className={discordButton}
      >
        Discord로 계속하기
      </Button>
    ),
  };

  return (
    <div className="flex flex-col gap-3" aria-busy={busy}>
      {/* 로그인하는 동안은 버튼을 다시 누를 수 없다(회사 스크립트가 그린 애플 · 구글 버튼은 disabled를 받지 않아 칸째 막는다) */}
      <div
        inert={busy}
        className={
          busy ? 'flex flex-col gap-3 opacity-60' : 'flex flex-col gap-3'
        }
      >
        {shown.map((p) => buttons[p])}
      </div>
      {shown.length === 0 && !error && (
        <Text variant="body" tone="muted" className="text-center">
          지금은 로그인할 수 없어요
        </Text>
      )}
      {error && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="text-center"
        >
          {error}
        </Text>
      )}
    </div>
  );
}
