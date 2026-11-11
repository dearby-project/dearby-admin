import { useRef, useState } from 'react';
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
  Text,
} from '@dearby/design-system';
import type { Tag } from '@/entities/program';
import { LoadError } from '@/shared/ui';

// 이름에 넣은 글자가 들어 있으면(대소문자 무시) 남긴다. cmdk 기본 거르기(흩어진 글자 맞춤)는 엉뚱한 태그까지 남긴다
const containsName = (_value: string, search: string, keywords?: string[]) =>
  keywords?.some((name) =>
    name.toLowerCase().includes(search.trim().toLowerCase()),
  )
    ? 1
    : 0;

/**
 * 태그 고르기: 고른 태그(붙인 순서)를 칩으로 보이고 칩의 X로 뗀다. "태그 붙이기"를 누르면 태그 사전에서 찾는 목록이 펼쳐진다.
 * 태그 사전을 고치는 화면은 아직 없다
 */
export function TagPicker({
  id,
  selected,
  max,
  options,
  pending,
  error,
  onRetry,
  onChange,
}: {
  id: string;
  selected: Tag[];
  max: number;
  options: Tag[] | undefined;
  pending: boolean;
  error: string | null;
  onRetry: () => void;
  onChange: (tags: Tag[]) => void;
}) {
  const [open, setOpen] = useState(false);
  // 고른 뒤에도 초점을 찾기 칸에 둔다: 목록 줄을 누르면 초점이 시트로 빠져 Esc가 시트 전체를 닫는다
  const input = useRef<HTMLInputElement>(null);
  const chosen = new Set(selected.map((tag) => tag.id));
  return (
    <div className="flex flex-col gap-2">
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="붙인 태그">
          {selected.map((tag) => (
            <li
              key={tag.id}
              className="flex h-8 items-center gap-1 rounded-full border border-border pl-3 pr-1 text-caption"
            >
              {tag.name}
              <button
                type="button"
                aria-label={`${tag.name} 떼기`}
                className="flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  onChange(selected.filter((item) => item.id !== tag.id));
                  // 누른 X가 사라지므로 초점을 "태그 붙이기"로 옮긴다
                  document.getElementById(id)?.focus();
                }}
              >
                <Icon name="close" size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button
        id={id}
        type="button"
        variant="outline"
        size="sm"
        icon="add"
        aria-expanded={open}
        aria-disabled={selected.length >= max}
        className="self-start aria-disabled:opacity-50"
        onClick={() => {
          if (selected.length < max || open) setOpen(!open);
        }}
      >
        태그 붙이기
      </Button>
      {open &&
        (pending ? (
          <Skeleton className="h-44 w-full" />
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : (
          <Command
            filter={containsName}
            className="max-h-72"
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              setOpen(false);
              document.getElementById(id)?.focus();
            }}
          >
            <CommandInput
              ref={input}
              autoFocus
              placeholder="태그 이름"
              aria-label="태그 찾기"
            />
            <CommandList>
              <CommandEmpty>찾는 태그가 없어요</CommandEmpty>
              <CommandGroup>
                {options
                  ?.filter((tag) => !chosen.has(tag.id))
                  .map((tag) => (
                    <CommandItem
                      key={tag.id}
                      value={tag.id}
                      keywords={[tag.name]}
                      onSelect={() => {
                        const next = [...selected, tag];
                        onChange(next);
                        if (next.length < max) return input.current?.focus();
                        setOpen(false);
                        document.getElementById(id)?.focus();
                      }}
                    >
                      {tag.name}
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        ))}
      <Text variant="caption" tone="muted" className="px-4">
        {selected.length} / {max}개
      </Text>
    </div>
  );
}
