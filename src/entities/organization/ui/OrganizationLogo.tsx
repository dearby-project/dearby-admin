'use client';

import { useState } from 'react';
import {
  AvatarFallback,
  AvatarImage,
  AvatarRoot,
  cn,
} from '@dearby/design-system';
import { BRANDFETCH_CLIENT_ID } from '../config';
import type { OrganizationKind } from '../model/types';
import { KindIcon } from './KindIcon';

type Thumbnail = {
  logoUrl: string | null;
  homepageDomain: string | null;
  kind: OrganizationKind | null;
  initial: string;
  brandColor: string | null;
};

/**
 * 조직 썸네일. 순서: 로고 → 홈페이지 도메인의 Brandfetch 아이콘(hotlink, fallback/404로 로고가 없으면 진짜 404를 받아 다음 단계로 넘어간다, 클라이언트 id가 있을 때) → 종류 아이콘 → 첫 글자.
 * 이미지를 불러오지 못하면 다음 단계로 넘어간다. 로고 주소가 바뀌면 처음부터 다시 시도한다
 */
export function OrganizationLogo({
  size = 'md',
  className,
  ...thumbnail
}: Thumbnail & { size?: 'md' | 'lg'; className?: string }) {
  const sources = [
    thumbnail.logoUrl,
    thumbnail.homepageDomain && BRANDFETCH_CLIENT_ID
      ? `https://cdn.brandfetch.io/${encodeURIComponent(thumbnail.homepageDomain)}/fallback/404/icon?c=${encodeURIComponent(BRANDFETCH_CLIENT_ID)}`
      : null,
  ].filter((source): source is string => source !== null);
  return (
    <Frames
      key={sources.join(' ')}
      sources={sources}
      size={size}
      className={className}
      {...thumbnail}
    />
  );
}

function Frames({
  sources,
  size,
  className,
  kind,
  initial,
  brandColor,
}: Thumbnail & {
  sources: string[];
  size: 'md' | 'lg';
  className?: string;
}) {
  // 앞에서부터 차례로 시도: 실패한 개수만큼 건너뛴다
  const [failed, setFailed] = useState(0);
  const source = sources[failed];
  return (
    <AvatarRoot
      className={cn(
        size === 'lg' ? 'size-16' : 'size-10',
        'flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-accent',
        className,
      )}
    >
      {source && (
        <AvatarImage
          key={source}
          src={source}
          alt=""
          className="size-full object-cover"
          onLoadingStatusChange={(status) => {
            if (status === 'error') setFailed((count) => count + 1);
          }}
        />
      )}
      <AvatarFallback
        className={cn(
          'flex size-full items-center justify-center',
          kind || !brandColor
            ? 'text-muted-foreground'
            : 'font-semibold text-white',
          size === 'lg' ? 'text-xl' : 'text-base',
        )}
        style={
          !kind && brandColor ? { backgroundColor: brandColor } : undefined
        }
      >
        {kind ? (
          <KindIcon kind={kind} size={size === 'lg' ? 32 : 20} />
        ) : (
          initial
        )}
      </AvatarFallback>
    </AvatarRoot>
  );
}
