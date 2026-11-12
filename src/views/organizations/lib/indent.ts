import type { CSSProperties } from 'react';

/** 그릴 단계 수 상한: 더 깊어도 이 깊이로 그린다 */
const MAX_DEPTH = 6;

/** 나무에서 깊이만큼 들여쓰는 값: 한 단계는 좁은 화면 12px · 그 밖 24px(깊은 줄이 이름 칸을 먹지 않게) */
export const depthStyle = (depth: number) =>
  ({ '--depth': Math.min(depth, MAX_DEPTH) }) as CSSProperties;

const STEP = '[--step:12px] sm:[--step:24px]';
export const INDENT_CLASS = `ml-[calc(var(--depth)*var(--step))] ${STEP}`;
/** 줄 안내(불러오는 중 · 오류 · 더 보기)는 펼침 단추 자리(36px)만큼 더 들여 이름과 맞춘다 */
export const NOTE_CLASS = `ml-[calc(var(--depth)*var(--step)+36px)] ${STEP}`;
