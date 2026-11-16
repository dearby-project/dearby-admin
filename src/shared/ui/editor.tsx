import { useId, type ReactNode } from 'react';
import { Button, Text } from '@dearby/design-system';

// 전체 화면 편집기(활동 · 시간표)가 함께 쓰는 틀: 묶음 카드, 줄 순서 버튼, 더하기 · 빼기 뒤 초점, 절 안 오류

/** 편집기의 한 묶음(카드). 제목은 h2라 화면 읽기가 묶음 사이를 건너뛸 수 있다 */
export function Section({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 rounded-xl border border-border p-4 md:p-5"
    >
      <div className="flex min-h-9 flex-wrap items-center gap-2">
        <Text as="h2" id={id} variant="control" className="flex-1">
          {title}
        </Text>
        {actions}
      </div>
      {children}
    </section>
  );
}

/**
 * 더하기 · 빼기 뒤 초점 옮기기: 다시 그린 다음 그 줄(data-row)의 첫 컨트롤로, 줄이 없으면 fallback id로.
 * 빼면 버튼이 사라져 초점이 문서로 떨어지고, 더하면 새 줄이 어디 생겼는지 화면 읽기가 모르기 때문이다
 */
export function focusRow(key: string | null, fallback: string) {
  requestAnimationFrame(() => {
    const row =
      key &&
      document.querySelector<HTMLElement>(
        `[data-row="${key}"] :is(input, textarea, button)`,
      );
    (row || document.getElementById(fallback))?.focus();
  });
}

/** 다시 그린 다음 selector에 맞는 요소로 초점을 옮기고 보이게 한다 */
export function focusSoon(selector: string) {
  requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>(selector);
    target?.focus();
    target?.scrollIntoView({ block: 'center' });
  });
}

/** 줄 순서 옮기기 · (복제) · 빼기 버튼(목록의 한 줄) */
export function RowActions({
  name,
  first,
  last,
  onUp,
  onDown,
  onDuplicate,
  onRemove,
  removable = true,
}: {
  /** 화면 읽기에 붙는 줄 이름("면접 일정") */
  name: string;
  /** false면 빼기를 막는다(묶음의 마지막 항목) */
  removable?: boolean;
  first: boolean;
  last: boolean;
  onUp: () => void;
  onDown: () => void;
  /** 주면 "복제" 버튼이 생긴다 */
  onDuplicate?: () => void;
  /** 누른 빼기 버튼을 받는다(되물을 때 초점을 돌려주려고) */
  onRemove: (button: HTMLElement) => void;
}) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${name} 위로`}
        aria-disabled={first}
        className="aria-disabled:opacity-50"
        onClick={() => !first && onUp()}
      >
        위로
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${name} 아래로`}
        aria-disabled={last}
        className="aria-disabled:opacity-50"
        onClick={() => !last && onDown()}
      >
        아래로
      </Button>
      {onDuplicate && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`${name} 복제`}
          onClick={onDuplicate}
        >
          복제
        </Button>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-destructive aria-disabled:opacity-50"
        aria-label={`${name} 빼기`}
        aria-disabled={!removable}
        onClick={(e) => removable && onRemove(e.currentTarget)}
      >
        빼기
      </Button>
    </div>
  );
}

/** 서버 400 안내를 그 절 안에 보인다(아래 저장 줄에도 같은 안내가 있다) */
export function SectionError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text variant="caption" tone="destructive" className="px-1">
      {`저장하지 못했어요: ${message}`}
    </Text>
  );
}
