import type { JobCategoryNode, JobCategoryRow } from '../model/types';

/** 나무를 서버 순서(형제는 position 순) 그대로 위에서 아래로 펼친다 */
export function flattenTree(
  nodes: JobCategoryNode[],
  parent: JobCategoryRow | null = null,
): JobCategoryRow[] {
  return nodes.flatMap((node) => {
    const row: JobCategoryRow = {
      node,
      parentId: parent?.node.id ?? null,
      depth: parent ? parent.depth + 1 : 0,
      path: [...(parent?.path ?? []), node.names.ko],
    };
    return [row, ...flattenTree(node.children, row)];
  });
}

/** 그 분류와 그 아래 모든 분류의 id. 부모로 고를 수 없다(순환) */
export function selfAndDescendants(node: JobCategoryNode): Set<string> {
  const ids = new Set<string>([node.id]);
  for (const child of node.children)
    for (const id of selfAndDescendants(child)) ids.add(id);
  return ids;
}

/** 그 부모(null이면 맨 위) 아래의 다음 순서: 형제 가운데 가장 큰 position + 1 */
export function nextPosition(rows: JobCategoryRow[], parentId: string | null) {
  const siblings = rows.filter((row) => row.parentId === parentId);
  return siblings.reduce((max, row) => Math.max(max, row.node.position + 1), 0);
}
