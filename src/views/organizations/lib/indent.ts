/** 나무에서 한 단계 들여쓰기(px)와 그릴 단계 수 상한: 더 깊어도 이 깊이로 그린다 */
const STEP = 24;
const MAX_DEPTH = 6;

export const indentOf = (depth: number) => Math.min(depth, MAX_DEPTH) * STEP;
