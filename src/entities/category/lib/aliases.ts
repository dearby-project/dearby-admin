// 서버 규칙(job-category.md · rank-category.md): 별칭은 20개까지, 하나는 앞뒤 공백을 지우고 30자까지, 한 줄
export const ALIAS_MAX_COUNT = 20;
export const ALIAS_MAX_LENGTH = 30;

/** 입력 칸(한 줄에 하나)을 별칭 목록으로: 앞뒤 공백을 지우고 빈 줄은 버린다. 중복은 서버가 정리한다 */
export const parseAliases = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');

/** 별칭 입력의 문제(없으면 null). 서버도 400으로 막는 개수 · 길이를 미리 알린다 */
export function aliasesProblem(aliases: string[]) {
  if (aliases.length > ALIAS_MAX_COUNT)
    return `별칭은 ${ALIAS_MAX_COUNT}개까지 넣을 수 있어요`;
  if (aliases.some((alias) => Array.from(alias).length > ALIAS_MAX_LENGTH))
    return `별칭은 하나에 ${ALIAS_MAX_LENGTH}자까지 넣을 수 있어요`;
  return null;
}
