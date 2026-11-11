const formatter = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Seoul',
});

/** 서버의 ISO 시각을 한국 시간 "2026. 11. 11. 14:05"로 */
export const formatDateTime = (iso: string) => formatter.format(new Date(iso));
