'use client';

import { Button, cn, Skeleton, Text } from '@dearby/design-system';
import type { OrganizationListItem } from '@/entities/organization';
import { DataCell, DataRow } from '@/shared/ui';
import { depthStyle, NOTE_CLASS } from '../lib/indent';
import { useBranch } from '../model/useBranch';
import { OrganizationTreeRow, type TrailItem } from './OrganizationTreeRow';

/**
 * 펼친 조직의 하위 조직 줄들(표 안이라 줄 조각을 돌려준다). 첫 쪽 불러오는 줄 · 오류 줄 · 더 보기 줄을 함께 그리고,
 * 자식이 펼쳐져 있으면 그 자식의 가지를 이어 그린다(재귀). 펼침 집합과 토글은 위에서 받는다.
 * trail은 이 가지 위의 조직들(화면 읽기용 이름, 그리고 위에 이미 있는 조직을 다시 펼치지 않는 데 쓴다)
 */
export function OrganizationBranch({
  parentId,
  depth,
  trail,
  opened,
  onToggle,
}: {
  parentId: string;
  /** 이 가지의 줄 깊이(최상위 조직의 하위가 1) */
  depth: number;
  trail: TrailItem[];
  opened: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const branch = useBranch(parentId);
  // 줄 안내(불러오는 중 · 오류 · 더 보기)는 펼침 단추 자리만큼 더 들여 이름과 맞춘다
  const noteStyle = depthStyle(depth);

  return (
    <>
      {branch.items.map((child) => (
        <OrganizationNode
          key={child.id}
          organization={child}
          depth={depth}
          trail={trail}
          opened={opened}
          onToggle={onToggle}
        />
      ))}
      {branch.loading && (
        <DataRow>
          <DataCell colSpan={2}>
            <Skeleton
              className={cn('h-6 w-64', NOTE_CLASS)}
              style={noteStyle}
            />
            <span className="sr-only">하위 조직 불러오는 중</span>
          </DataCell>
        </DataRow>
      )}
      {branch.error && (
        <DataRow>
          <DataCell colSpan={2}>
            <div
              className={cn('flex items-center gap-3', NOTE_CLASS)}
              style={noteStyle}
            >
              <Text variant="body" role="alert">
                {branch.error}
              </Text>
              <Button variant="mint" size="sm" onClick={branch.retry}>
                다시 시도
              </Button>
            </div>
          </DataCell>
        </DataRow>
      )}
      {branch.hasMore && (
        <DataRow>
          <DataCell colSpan={2}>
            <div className={NOTE_CLASS} style={noteStyle}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-disabled={branch.loadingMore}
                onClick={() => !branch.loadingMore && branch.loadMore()}
              >
                {branch.loadingMore
                  ? '불러오는 중'
                  : `더 보기 (${branch.remaining}곳 남음)`}
              </Button>
            </div>
          </DataCell>
        </DataRow>
      )}
    </>
  );
}

/** 조직 한 줄과, 펼쳐져 있으면 그 아래 가지. 최상위 줄은 depth 0 · 빈 trail로 부른다 */
export function OrganizationNode({
  organization,
  depth = 0,
  trail = [],
  opened,
  onToggle,
}: {
  organization: OrganizationListItem;
  depth?: number;
  trail?: TrailItem[];
  opened: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const expanded = opened.has(organization.id);
  // 서버는 순환을 막지만 다른 운영자가 그사이 옮겼다면 묵은 화면이 위 조직을 다시 가리킬 수 있다: 위에 있는 조직은 하위가 없는 줄로 그려 펼치지 않는다
  const cyclic = trail.some((item) => item.id === organization.id);
  return (
    <>
      <OrganizationTreeRow
        organization={
          cyclic ? { ...organization, childCount: 0 } : organization
        }
        depth={depth}
        trail={trail}
        expanded={expanded && !cyclic}
        onToggle={onToggle}
      />
      {expanded && !cyclic && organization.childCount > 0 && (
        <OrganizationBranch
          parentId={organization.id}
          depth={depth + 1}
          trail={[...trail, { id: organization.id, name: organization.name }]}
          opened={opened}
          onToggle={onToggle}
        />
      )}
    </>
  );
}
