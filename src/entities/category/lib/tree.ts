import type { CategoryNode, CategoryRow } from '../model/types';

/** 나무를 서버 순서(형제는 position 순) 그대로 위에서 아래로 펼친다 */
export function flattenTree(
  nodes: CategoryNode[],
  parent: CategoryRow | null = null,
): CategoryRow[] {
  return nodes.flatMap((node) => {
    const row: CategoryRow = {
      node,
      parentId: parent?.node.id ?? null,
      depth: parent ? parent.depth + 1 : 0,
      path: [...(parent?.path ?? []), node.names.ko],
    };
    return [row, ...flattenTree(node.children, row)];
  });
}

/** 맨 위부터 그 분류까지의 한국어 이름 경로("회사 › 사원"). 펼친 나무에 없으면(아직 못 받았거나 방금 지움) fallback */
export const categoryPath = (
  rows: CategoryRow[] | undefined,
  id: string,
  fallback: string,
) => rows?.find((row) => row.node.id === id)?.path.join(' › ') ?? fallback;

/** 그 분류와 그 아래 모든 분류의 id. 부모로 고를 수 없다(순환) */
export function selfAndDescendants(node: CategoryNode): Set<string> {
  const ids = new Set<string>([node.id]);
  for (const child of node.children)
    for (const id of selfAndDescendants(child)) ids.add(id);
  return ids;
}

/** 그 부모(null이면 맨 위) 아래의 다음 순서: 형제 가운데 가장 큰 position + 1 */
export function nextPosition(rows: CategoryRow[], parentId: string | null) {
  const siblings = rows.filter((row) => row.parentId === parentId);
  return siblings.reduce((max, row) => Math.max(max, row.node.position + 1), 0);
}
