import Link from 'next/link';
import { Button, cn, Icon, Text } from '@dearby/design-system';
import {
  OrganizationLogo,
  OrganizationName,
  type OrganizationListItem,
} from '@/entities/organization';
import { DeleteOrganization } from '@/features/review-organization';
import { DataCell, DataRow } from '@/shared/ui';
import { depthStyle, INDENT_CLASS } from '../lib/indent';

/** 나무에서 어떤 줄 위의 조직(가장 위가 앞) */
export type TrailItem = { id: string; name: string };

/**
 * 조직 한 줄(상태 없음). 나무에서는 depth만큼 들여 쓰고(위 조직은 들여쓰기로 보여 이름만) 하위 조직이 있으면 펼침 단추를 둔다(onToggle을 주면).
 * 검색 결과(평평한 목록)는 onToggle 없이 상위 이름 사슬(ancestorNames)을 이름 앞에 붙인다.
 * trail은 나무에서 이 줄 위의 조직들이고 이름은 화면 읽기에만 읽힌다("고려강재장, 고려에이치씨 아래")
 */
export function OrganizationTreeRow({
  organization,
  depth = 0,
  trail = [],
  expanded = false,
  onToggle,
}: {
  organization: OrganizationListItem;
  depth?: number;
  trail?: TrailItem[];
  expanded?: boolean;
  onToggle?: (id: string) => void;
}) {
  const { id, name, ancestorNames, childCount, isBusinessGroup, region } =
    organization;
  return (
    <DataRow>
      <DataCell header>
        <div
          className={cn('flex items-center gap-1', INDENT_CLASS)}
          style={depthStyle(depth)}
        >
          {onToggle && (
            <span className="grid size-8 shrink-0 place-items-center">
              {childCount > 0 && (
                <Button
                  type="button"
                  variant="plain"
                  size="icon-sm"
                  className="size-8 [&_svg]:size-4"
                  aria-expanded={expanded}
                  aria-label={`${name} 하위 조직 ${childCount}곳`}
                  onClick={() => onToggle(id)}
                >
                  <Icon name={expanded ? 'chevronDown' : 'chevronRight'} />
                </Button>
              )}
            </span>
          )}
          <Link
            href={`/organizations/${id}`}
            id={`organization-${id}`}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <OrganizationLogo {...organization} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
              <OrganizationName
                name={name}
                ancestorNames={onToggle ? [] : ancestorNames}
                isBusinessGroup={isBusinessGroup}
                region={region}
              />
              {trail.length > 0 && (
                <span className="sr-only">
                  , {trail.map((item) => item.name).join(' › ')} 아래
                </span>
              )}
              {childCount > 0 && (
                <Text
                  variant="caption"
                  tone="muted"
                  tabular
                  className="shrink-0 whitespace-nowrap sm:ml-auto"
                >
                  하위 {childCount}곳
                </Text>
              )}
            </span>
          </Link>
        </div>
      </DataCell>
      <DataCell>
        <div className="flex justify-end gap-2 whitespace-nowrap">
          <DeleteOrganization
            organization={organization}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive"
                aria-label={`${name} 지우기`}
              >
                지우기
              </Button>
            }
          />
        </div>
      </DataCell>
    </DataRow>
  );
}
