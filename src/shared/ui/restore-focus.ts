/**
 * 시트 · 대화상자의 onCloseAutoFocus에 넘긴다. Radix는 닫히면 연 버튼(Trigger)으로 초점을 돌리는데,
 * 그 버튼이 사라졌으면(그 줄을 지우거나 합침) 초점이 문서(body)에 떨어진다. 그때는 화면 제목(h1)으로 옮긴다
 */
export function restoreFocus() {
  requestAnimationFrame(() => {
    if (document.activeElement && document.activeElement !== document.body)
      return;
    document.querySelector<HTMLElement>('main h1')?.focus();
  });
}
