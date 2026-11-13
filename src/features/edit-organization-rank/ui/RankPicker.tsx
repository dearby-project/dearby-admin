import { useState } from 'react';
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Icon,
  Skeleton,
} from '@dearby/design-system';
import { categoryPath, type CategoryRow } from '@/entities/category';
import { containsKeyword } from '@/shared/lib';
import { LoadError } from '@/shared/ui';

/**
 * 직급 노드 고르기(어느 깊이든): 버튼이 지금 고른 직급의 경로("회사 › 사원")를 보이고, 누르면 직급 나무를 펼친 목록이 열린다.
 * 처음에는 열려 있고, 이름 · 영어 이름 · 별칭 · 경로에 든 글자로 거른다(받은 나무 안에서 거른다)
 */
export function RankPicker({
  id,
  labelId,
  rows,
  selected,
  pending,
  error,
  onSelect,
  onRetry,
}: {
  id: string;
  /** 칸 이름 글자(label)의 id: 버튼 이름에 고른 값을 함께 읽히려고 쓴다 */
  labelId: string;
  rows: CategoryRow[] | undefined;
  selected: string | null;
  pending: boolean;
  error: string | null;
  onSelect: (id: string) => void;
  onRetry: () => void;
}) {
  const [open, setOpen] = useState(true);
  // 접으면 목록 안에 있던 초점이 사라지므로 이 버튼으로 옮긴다
  const collapse = () => {
    setOpen(false);
    document.getElementById(id)?.focus();
  };
  const choose = (rankId: string) => {
    onSelect(rankId);
    collapse();
  };
  return (
    <div className="flex flex-col gap-2">
      <Button
        id={id}
        type="button"
        variant="outline"
        size="lg"
        block
        aria-labelledby={`${labelId} ${id}`}
        aria-expanded={open}
        className="justify-between font-normal"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="min-w-0 truncate">
          {selected && rows
            ? categoryPath(rows, selected, '직급 고르기')
            : '직급 고르기'}
        </span>
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={16} />
      </Button>
      {open &&
        (pending ? (
          <Skeleton className="h-44 w-full" />
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : (
          <Command
            filter={containsKeyword}
            className="max-h-72"
            onKeyDown={(event) => {
              // Esc는 목록만 접는다(시트 전체가 닫혀 고른 것을 잃지 않게)
              if (event.key !== 'Escape') return;
              event.stopPropagation();
              collapse();
            }}
          >
            <CommandInput
              autoFocus
              placeholder="직급 이름"
              aria-label="직급 찾기"
              maxLength={100}
            />
            <CommandList>
              <CommandEmpty>찾는 직급이 없어요</CommandEmpty>
              <CommandGroup>
                {rows?.map(({ node, path }) => (
                  <CommandItem
                    key={node.id}
                    value={node.id}
                    keywords={[
                      path.join(' › '),
                      ...(node.names.en ? [node.names.en] : []),
                      ...node.aliases,
                    ]}
                    onSelect={() => choose(node.id)}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {path.join(' › ')}
                    </span>
                    {selected === node.id && (
                      <>
                        <Icon name="check" size={16} />
                        <span className="sr-only">(고름)</span>
                      </>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        ))}
    </div>
  );
}
