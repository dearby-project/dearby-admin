'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  Skeleton,
  Text,
  toast,
} from '@dearby/design-system';
import {
  collectionErrorMessage,
  saveDiscoveryKeywords,
  useDiscoveryKeywords,
  useRefreshCollection,
} from '@/entities/collection';
import { formatDateTime } from '@/shared/lib';
import { LoadError, SectionError } from '@/shared/ui';

/** 서버 한도(docs/api/collection.md "키워드"): 1~20개, 하나에 1~20자 */
const KEYWORD_MIN = 1;
const KEYWORD_MAX = 20;
const KEYWORD_LENGTH = 20;

/** 입력 글을 키워드로: 앞뒤 공백을 걷는다 */
const clean = (value: string) => value.trim();

/**
 * 찾기 키워드 편집: 칩으로 더하고 빼서 저장한다(통째로 바꾸기). 키워드를 바꿔도 이미 찾은 조직을 다시 찾지는 않는다.
 * 빼면 버튼이 사라져 초점이 문서로 떨어지므로 입력 칸으로 옮긴다
 */
export function KeywordsEditor() {
  const keywords = useDiscoveryKeywords();
  if (keywords.isError)
    return (
      <LoadError
        message={collectionErrorMessage(
          keywords.error,
          '키워드를 불러오지 못했어요',
        )}
        onRetry={() => void keywords.refetch()}
      />
    );
  if (!keywords.data) return <Skeleton className="h-24 w-full" />;
  return (
    <KeywordsForm
      // 저장해서 서버 값이 바뀌면 입력을 그 값으로 다시 채운다
      key={keywords.data.updatedAt ?? 'default'}
      saved={keywords.data.keywords}
      updatedAt={keywords.data.updatedAt}
      updatedBy={
        keywords.data.updatedByUser?.name ??
        keywords.data.updatedByUser?.handle ??
        null
      }
    />
  );
}

function KeywordsForm({
  saved,
  updatedAt,
  updatedBy,
}: {
  saved: string[];
  updatedAt: string | null;
  updatedBy: string | null;
}) {
  const id = useId();
  const refresh = useRefreshCollection();
  const input = useRef<HTMLInputElement>(null);
  const [list, setList] = useState<string[]>(saved);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');

  const changed =
    list.length !== saved.length || list.some((word, i) => word !== saved[i]);

  const add = () => {
    const word = clean(text);
    if (word === '') return;
    if (word.length > KEYWORD_LENGTH) {
      setProblem(`키워드는 ${KEYWORD_LENGTH}자까지예요`);
      return;
    }
    if (list.includes(word)) {
      setProblem('이미 있는 키워드예요');
      return;
    }
    if (list.length >= KEYWORD_MAX) {
      setProblem(`키워드는 ${KEYWORD_MAX}개까지예요`);
      return;
    }
    setList([...list, word]);
    setText('');
    setProblem(null);
    setAnnounce(`${word}을(를) 더했어요`);
  };
  const remove = (word: string) => {
    setList(list.filter((item) => item !== word));
    setProblem(null);
    setAnnounce(`${word}을(를) 뺐어요`);
    input.current?.focus();
  };

  const save = useMutation({
    mutationFn: () => saveDiscoveryKeywords(list),
    onSuccess: async () => {
      await refresh();
      toast('키워드를 저장했어요');
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (clean(text) !== '') {
      setProblem('입력한 키워드를 "더하기"로 먼저 더해 주세요');
      return;
    }
    if (list.length < KEYWORD_MIN) {
      setProblem('키워드를 하나 이상 남겨 주세요');
      return;
    }
    save.mutate();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field>
        <FieldLabel htmlFor={`${id}-keyword`}>키워드 더하기</FieldLabel>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            ref={input}
            id={`${id}-keyword`}
            value={text}
            maxLength={KEYWORD_LENGTH + 5}
            autoComplete="off"
            placeholder="예: 대회"
            aria-invalid={problem !== null}
            aria-describedby={`${id}-help`}
            className="max-w-60 border border-border"
            onChange={(e) => {
              setText(e.target.value);
              setProblem(null);
            }}
            onKeyDown={(e) => {
              // 엔터로 키워드를 더한다(저장은 "저장" 단추로만)
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                add();
              }
            }}
          />
          <Button type="button" variant="outline" onClick={add}>
            더하기
          </Button>
        </div>
        <FieldDescription
          id={`${id}-help`}
          className={problem ? 'px-4 text-destructive' : 'px-4'}
        >
          {problem ??
            `조직 이름 + 키워드로 검색해요. ${KEYWORD_MIN}~${KEYWORD_MAX}개, 하나에 ${KEYWORD_LENGTH}자까지예요. 바꿔도 이미 찾은 조직은 다시 찾지 않아요`}
        </FieldDescription>
      </Field>
      <ul
        aria-label={`찾기 키워드 ${list.length}개`}
        className="flex flex-wrap gap-2"
      >
        {list.map((word) => (
          <li
            key={word}
            className="flex items-center gap-1 rounded-full border border-border py-0.5 pl-3 pr-1 text-body"
          >
            <span>{word}</span>
            <button
              type="button"
              aria-label={`${word} 빼기`}
              onClick={() => remove(word)}
              className="flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span aria-hidden>×</span>
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {announce}
      </p>
      <SectionError
        message={
          save.isError
            ? collectionErrorMessage(save.error, '다시 시도해 주세요')
            : null
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          variant="mint"
          disabled={save.isPending || !changed}
        >
          {save.isPending ? '저장하는 중' : '저장'}
        </Button>
        {updatedAt && (
          <Text variant="caption" tone="muted">
            {formatDateTime(updatedAt)}
            {updatedBy ? ` ${updatedBy}` : ''}이(가) 마지막으로 고쳤어요
          </Text>
        )}
      </div>
    </form>
  );
}
