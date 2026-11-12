import { Badge } from '@dearby/design-system';

/**
 * 조직 이름. 상위 사슬이 있으면 이름 앞에 흐리게 붙인다: "서울대학교 › 공과대학 › 컴퓨터공학부".
 * 기업집단이면 뒤에 "그룹" 배지(같은 이름의 회사와 구분). 지역(region)이 있으면 이름 아래 둘째 줄에 흐리게 보인다(같은 이름의 학교 구분). truncate는 고르기 버튼처럼 한 줄 칸에 쓸 때: 글은 말줄임, 배지는 그대로
 */
export function OrganizationName({
  name,
  ancestorNames,
  isBusinessGroup = false,
  region,
  truncate = false,
}: {
  name: string;
  ancestorNames: string[];
  isBusinessGroup?: boolean;
  region?: string | null;
  truncate?: boolean;
}) {
  const chain = ancestorNames.join(' › ');
  const badge = isBusinessGroup && (
    <Badge variant="mint" size="sm" className="shrink-0">
      그룹
    </Badge>
  );
  // 한 줄 칸에서는 넘칠 때 상위 사슬부터 말줄임하고 고른 조직의 이름과 배지는 남긴다
  return truncate ? (
    <span className="flex min-w-0 items-center">
      {chain && (
        <span className="mr-1 min-w-0 truncate text-muted-foreground">
          {chain} ›
        </span>
      )}
      <span className="max-w-full shrink-0 truncate">{name}</span>
      {badge && <span className="ml-2 flex shrink-0">{badge}</span>}
    </span>
  ) : (
    <span className="min-w-0 wrap-anywhere">
      {chain && <span className="text-muted-foreground">{chain} › </span>}
      {name}
      {badge && <span className="ml-2 align-middle">{badge}</span>}
      {region && (
        <span className="block text-caption text-muted-foreground">
          {region}
        </span>
      )}
    </span>
  );
}
