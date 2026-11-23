/** 줄 비교 결과의 한 줄: 같음 · 지워짐 · 더해짐 */
export type DiffLine = {
  kind: 'same' | 'removed' | 'added';
  text: string;
};

/** 표(LCS) 칸 수 상한. 넘으면 겹치는 부분을 찾지 않고 통째로 바뀐 것으로 본다 */
const MAX_CELLS = 16_000_000;

const linesOf = (text: string) =>
  text === '' ? [] : text.replace(/\r\n?/g, '\n').split('\n');

/**
 * 줄 단위 비교(최장 공통 부분 수열, LCS). before를 after로 바꾸는 데 필요한 줄을 앞에서부터 차례로 돌려준다.
 * 앞뒤로 같은 줄은 표에 넣지 않고 걷어 내서 비교할 범위를 줄인다. 새 의존성 없이 직접 짠 간단한 판이다
 */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = linesOf(before);
  const b = linesOf(after);
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tailA = a.length;
  let tailB = b.length;
  while (tailA > head && tailB > head && a[tailA - 1] === b[tailB - 1]) {
    tailA--;
    tailB--;
  }
  const midA = a.slice(head, tailA);
  const midB = b.slice(head, tailB);

  const result: DiffLine[] = a
    .slice(0, head)
    .map((text) => ({ kind: 'same', text }));
  result.push(...diffMiddle(midA, midB));
  result.push(
    ...a.slice(tailA).map((text): DiffLine => ({ kind: 'same', text })),
  );
  return result;
}

function diffMiddle(a: string[], b: string[]): DiffLine[] {
  const removed = (text: string): DiffLine => ({ kind: 'removed', text });
  const added = (text: string): DiffLine => ({ kind: 'added', text });
  if (a.length === 0) return b.map(added);
  if (b.length === 0) return a.map(removed);
  const width = b.length + 1;
  if ((a.length + 1) * width > MAX_CELLS)
    return [...a.map(removed), ...b.map(added)];

  // table[i][j] = a[i..]와 b[j..]의 공통 부분 수열 길이
  const table = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * width + j] =
        a[i] === b[j]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      result.push({ kind: 'same', text: a[i] });
      i++;
      j++;
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
      result.push(removed(a[i++]));
    } else {
      result.push(added(b[j++]));
    }
  }
  while (i < a.length) result.push(removed(a[i++]));
  while (j < b.length) result.push(added(b[j++]));
  return result;
}
