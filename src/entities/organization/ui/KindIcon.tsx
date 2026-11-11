import { Icon } from '@dearby/design-system';
import type { OrganizationKind } from '../model/types';

const SVG_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/**
 * 조직 종류 아이콘: 학교 · 회사 · 정부기관 · 연합동아리.
 * 학교(books)와 동아리(group)는 디자인 시스템 아이콘이고, 회사 · 정부기관은 디자인 시스템에 아직 없어 같은 선 굵기로 여기서 그린다
 */
export function KindIcon({
  kind,
  size,
}: {
  kind: OrganizationKind;
  size: 20 | 32;
}) {
  if (kind === 'SCHOOL') return <Icon name="books" size={size} />;
  if (kind === 'CLUB') return <Icon name="group" size={size} />;
  if (kind === 'COMPANY')
    return (
      <svg {...SVG_PROPS} width={size} height={size}>
        <path d="M5 20.5V4.5h9v16M14 9.5h5v11M3.5 20.5h17M8.5 8h2M8.5 12h2M8.5 16h2M16 13h1M16 16.5h1" />
      </svg>
    );
  return (
    <svg {...SVG_PROPS} width={size} height={size}>
      <path d="M3.5 9.5 12 4l8.5 5.5zM6 12v6M10 12v6M14 12v6M18 12v6M3.5 20.5h17" />
    </svg>
  );
}
