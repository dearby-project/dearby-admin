'use client';

import { useId, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  Text,
  toast,
} from '@dearby/design-system';
import {
  collectionErrorMessage,
  issueCollectorToken,
  revokeCollectorToken,
  useRefreshCollection,
  type CollectorToken,
} from '@/entities/collection';
import { Section, ConfirmDialog } from '@/shared/ui';

/** 서버 한도: 이름 50자 */
const NAME_MAX = 50;

/**
 * 서비스 토큰 발급. 응답의 token은 이때 한 번만 받으므로 이 컴포넌트의 상태에만 두고 화면에 보인다.
 * 닫으면 상태에서 지워져 다시 볼 수 없다. 쿼리 캐시 · 저장소 · 주소 · 로그에는 남기지 않는다(그래서 useMutation 대신 직접 부른다)
 */
export function IssueCollectorToken() {
  const id = useId();
  const refresh = useRefreshCollection();
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<{ name: string; token: string } | null>(
    null,
  );
  const [copied, setCopied] = useState<'done' | 'failed' | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed === '' || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await issueCollectorToken(trimmed);
      setIssued({ name: result.name, token: result.token });
      setCopied(null);
      setName('');
      await refresh();
    } catch (cause) {
      setError(collectionErrorMessage(cause, '토큰을 발급하지 못했어요'));
    } finally {
      setPending(false);
    }
  };

  const copy = async () => {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.token);
      setCopied('done');
      toast('토큰을 복사했어요');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <Section title="발급">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
        <Field className="min-w-60 flex-1">
          <FieldLabel htmlFor={`${id}-name`}>이름</FieldLabel>
          <Input
            className="border border-border"
            id={`${id}-name`}
            value={name}
            maxLength={NAME_MAX}
            autoComplete="off"
            placeholder="예: 수집 배치 운영 서버"
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Button
          type="submit"
          variant="mint"
          disabled={pending || name.trim() === ''}
        >
          {pending ? '발급하는 중' : '토큰 발급'}
        </Button>
      </form>
      <FieldDescription className="px-1">
        어느 배치에 쓰는지 알아볼 이름을 적어요. 발급한 토큰은 배치 컨테이너의
        환경 변수에만 두고 저장소에는 넣지 않아요
      </FieldDescription>
      {error && (
        <Text variant="caption" tone="destructive" role="alert">
          {error}
        </Text>
      )}
      {issued && (
        <div
          role="group"
          aria-label={`${issued.name} 토큰`}
          className="flex flex-col gap-3 rounded-md border border-border px-4 py-3"
        >
          <Text variant="body" weight="semibold">
            토큰을 발급했어요: {issued.name}
          </Text>
          <Text variant="caption" tone="amber">
            이 값은 지금 한 번만 보여요. 닫으면 다시 볼 수 없으니 복사해 안전한
            곳에 두세요. 잃어버리면 거두고 새로 발급해야 해요
          </Text>
          <code className="select-all break-all rounded-md bg-muted px-3 py-2 font-mono text-caption">
            {issued.token}
          </code>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void copy()}
            >
              복사
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIssued(null)}
            >
              닫기
            </Button>
            {copied === 'done' && (
              <Text variant="caption" tone="muted" role="status">
                복사했어요
              </Text>
            )}
            {copied === 'failed' && (
              <Text variant="caption" tone="destructive" role="status">
                복사하지 못했어요. 값을 직접 선택해 복사해 주세요
              </Text>
            )}
          </div>
        </div>
      )}
    </Section>
  );
}

/** 토큰 거두기. 거둔 토큰으로 오는 배치 요청은 401이 된다 */
export function RevokeCollectorToken({ token }: { token: CollectorToken }) {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshCollection();
  const revoke = useMutation({
    mutationFn: () => revokeCollectorToken(token.id),
    onSuccess: async () => {
      await refresh();
      toast('토큰을 거뒀어요');
      setOpen(false);
    },
    onError: () => void refresh(),
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) revoke.reset();
      }}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-destructive"
          aria-label={`${token.name} 토큰 거두기`}
        >
          거두기
        </Button>
      }
      title="토큰 거두기"
      message={`${token.name} (${token.hint}…)\n이 토큰을 쓰는 배치는 더는 서버에 접근할 수 없어요. 되돌릴 수 없어요`}
      action="거두기"
      variant="destructive-fill"
      onConfirm={() => revoke.mutate()}
      pending={revoke.isPending}
      error={
        revoke.isError
          ? collectionErrorMessage(
              revoke.error,
              '거두지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}
