import { OrganizationLogo } from '@/entities/organization';
import type { Program } from '../model/types';

/**
 * 프로그램 썸네일: 프로그램 로고가 있으면 그것, 없으면 여는 조직의 썸네일(OrganizationLogo의 순서를 그대로 쓴다).
 * 프로그램 로고를 불러오지 못하면 OrganizationLogo가 다음 단계(조직 자동 아이콘 · 회사 도메인 로고 · 종류 아이콘 · 첫 글자)로 넘어간다.
 * 사용자가 연 프로그램은 연 사람의 사진 → 첫 글자다. 프로그램은 조직을 한 방향으로만 가리킨다(서버 프로그램 API)
 */
export function ProgramLogo({
  program,
  size,
  className,
}: {
  program: Pick<Program, 'logo' | 'organization' | 'host'>;
  size?: 'md' | 'lg';
  className?: string;
}) {
  const { organization, host } = program;
  return (
    <OrganizationLogo
      logoUrl={
        program.logo?.url ??
        (organization ? organization.logoUrl : (host?.logoUrl ?? null))
      }
      autoIconUrl={organization?.autoIconUrl ?? null}
      homepageDomain={organization?.homepageDomain ?? null}
      kind={organization?.kind ?? null}
      initial={organization?.initial ?? host?.initial ?? ''}
      brandColor={organization?.brandColor ?? host?.brandColor ?? null}
      size={size}
      className={className}
    />
  );
}
