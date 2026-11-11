'use client';

import { useState } from 'react';
import { cn, Icon } from '@dearby/design-system';
import type { Program } from '../model/types';

const BRANDFETCH_CLIENT_ID = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID;
/** 바탕색이 없을 때의 앱 기본색(서버 프로그램 API "썸네일과 커버") */
const DEFAULT_COLOR = '#007F80';

/**
 * 프로그램 썸네일. 그리는 순서(서버 프로그램 API "썸네일과 커버", 조직 API "썸네일"):
 * 프로그램 로고 → 조직이 보여 줄 로고(logoUrl) → 조직 도메인의 Brandfetch 로고(클라이언트 id가 있을 때) →
 * 조직 종류 아이콘 → 바탕색에 첫 글자. 사용자가 연 프로그램은 연 사람의 사진 → 첫 글자다.
 * 불러오지 못한 그림은 다음 것으로 넘어간다
 */
export function ProgramLogo({
  program,
  size = 'md',
  className,
}: {
  program: Pick<Program, 'logo' | 'brandColor' | 'organization' | 'host'>;
  size?: 'md' | 'lg';
  className?: string;
}) {
  const { organization, host } = program;
  const domain = organization?.homepageDomain;
  const urls = [
    program.logo?.url,
    organization ? organization.logoUrl : host?.logoUrl,
    domain && BRANDFETCH_CLIENT_ID
      ? `https://cdn.brandfetch.io/${encodeURIComponent(domain)}?c=${BRANDFETCH_CLIENT_ID}`
      : null,
  ].filter((url): url is string => Boolean(url));
  // 앞의 그림이 실패하면 다음으로. 같은 프로그램을 다시 그려도 실패한 주소를 다시 부르지 않는다
  const [failed, setFailed] = useState<string[]>([]);
  const url = urls.find((candidate) => !failed.includes(candidate));
  const color =
    program.brandColor ??
    organization?.brandColor ??
    host?.brandColor ??
    DEFAULT_COLOR;
  const initial = organization?.initial ?? host?.initial ?? '';

  return (
    <span
      className={cn(
        size === 'lg' ? 'size-16 text-[20px]' : 'size-10 text-[15px]',
        'flex shrink-0 items-center justify-center overflow-hidden rounded-md font-semibold',
        url || organization?.kind
          ? 'bg-muted text-muted-foreground'
          : 'text-white',
        className,
      )}
      style={url || organization?.kind ? undefined : { backgroundColor: color }}
      aria-hidden
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- 바깥 주소의 로고라 Next 이미지 최적화를 거치지 않는다
        <img
          key={url}
          src={url}
          alt=""
          className="size-full object-cover"
          onError={() => setFailed((list) => [...list, url])}
        />
      ) : organization?.kind ? (
        <Icon name="group" size={size === 'lg' ? 32 : 20} />
      ) : (
        initial
      )}
    </span>
  );
}
