import { ToggleGroup, ToggleGroupItem } from '@dearby/design-system';
import {
  CATEGORY_KIND_LABEL,
  CATEGORY_KINDS,
  type CategoryKind,
} from '@/entities/category';

/**
 * 분류 종류 탭(직무 | 직급, 상태 없음). 디자인 시스템에 탭 부품이 없어 분할 전환(ToggleGroup)을 쓴다(처리 상태 거르기와 같은 모양).
 * 고른 것을 다시 누르면 풀리는 것을 막아 항상 하나가 골라져 있다
 */
export function KindTabs({
  value,
  onChange,
}: {
  value: CategoryKind;
  onChange: (kind: CategoryKind) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      aria-label="분류 종류"
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next as CategoryKind);
      }}
      count={CATEGORY_KINDS.length}
      index={CATEGORY_KINDS.indexOf(value)}
      className="mb-4 w-full max-w-xs"
    >
      {CATEGORY_KINDS.map((kind) => (
        <ToggleGroupItem key={kind} value={kind}>
          {CATEGORY_KIND_LABEL[kind]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
