import { cn } from '@dearby/design-system';
import type { Category } from '../model/categories';

/**
 * 조직 갈래 나무(상태 없음). 넓은 화면은 왼쪽 세로 목록(학교 아래 갈래는 들여씀), 좁은 화면은 위에서 줄바꿈하는 칩이다.
 * 지금 갈래는 브랜드 옅은 채움이고 나머지는 채움 없이 둔다(회색 바탕 없음)
 */
export function CategoryNav({
  categories,
  current,
  onSelect,
}: {
  categories: Category[];
  current: Category;
  onSelect: (category: Category) => void;
}) {
  return (
    <nav aria-label="조직 갈래">
      <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-0.5">
        {categories.map((category) => {
          const selected = category === current;
          return (
            <li
              key={category.id}
              className={cn(category.depth === 1 && 'lg:pl-4')}
            >
              <button
                type="button"
                aria-current={selected ? 'true' : undefined}
                onClick={() => onSelect(category)}
                className={cn(
                  'h-9 rounded-full border px-4 text-left text-body outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-full lg:rounded-md lg:border-transparent',
                  selected
                    ? 'border-transparent bg-accent font-semibold text-mint-foreground'
                    : 'border-border text-foreground hover:bg-accent/40',
                )}
              >
                <span className="lg:hidden">
                  {category.chipLabel ?? category.label}
                </span>
                <span className="hidden lg:inline">{category.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
