/**
 * 찾기 목록(cmdk Command)의 거르기: 줄의 keywords 가운데 하나에 입력한 글자가 들어 있으면(대소문자 무시) 남긴다.
 * cmdk 기본 거르기(흩어진 글자 맞춤)는 엉뚱한 줄까지 남긴다
 */
export const containsKeyword = (
  _value: string,
  search: string,
  keywords?: string[],
) =>
  keywords?.some((keyword) =>
    keyword.toLowerCase().includes(search.trim().toLowerCase()),
  )
    ? 1
    : 0;
