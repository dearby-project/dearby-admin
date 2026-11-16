'use client';

import type { ReactNode } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Text,
} from '@dearby/design-system';
import { restoreFocus } from './restore-focus';

/**
 * 한 번 더 묻는 대화상자(웹 shared/ui ConfirmDialog와 같은 모양): 가운데 폭 320, 제목 · 안내 · 실패 안내 아래 "취소"와 확인 버튼.
 * 그만두기는 "취소" · Esc · 바깥 누르기이고 X 닫기는 없다. 열릴 때 첫 초점은 "취소"다(덜 파괴적인 쪽).
 * pending 동안에는 닫지 못한다(요청은 이미 갔으니 결과를 이 대화상자가 받는다).
 * 확인 버튼 색은 쓰는 쪽이 정한다: 지우기 · 합치기처럼 되돌릴 수 없는 일은 destructive-fill, 그 밖은 default
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  trigger,
  title,
  message,
  action,
  variant,
  onConfirm,
  pending,
  error,
  warning,
  blocked,
  onCloseFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 없으면 open으로만 연다(다른 버튼이 연 뒤 한 번 더 물을 때) */
  trigger?: ReactNode;
  title: string;
  message: string;
  action: string;
  variant: 'default' | 'destructive-fill';
  onConfirm: () => void;
  pending?: boolean;
  error?: string | null;
  /** 확인하기 전에 알릴 빨강 안내(예: 정원을 넘어 서버가 받지 않는다) */
  warning?: string | null;
  /** 확인 버튼을 막는다(warning과 함께 쓴다) */
  blocked?: boolean;
  /** 닫은 뒤 초점을 옮기는 함수(trigger 없이 연 대화상자). 없으면 연 버튼, 그것도 없으면 화면 제목으로 */
  onCloseFocus?: () => void;
}) {
  const change = (next: boolean) => {
    if (next || !pending) onOpenChange(next);
  };
  return (
    <Dialog open={open} onOpenChange={change}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        role="alertdialog"
        showClose={false}
        onCloseAutoFocus={(event) => {
          if (!onCloseFocus) return restoreFocus();
          event.preventDefault();
          onCloseFocus();
        }}
        className="w-[320px] max-w-[calc(100vw-32px)] gap-2 rounded-[24px] px-6 pb-6 pt-5"
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="whitespace-pre-line text-body">
          {message}
        </DialogDescription>
        {warning && (
          <Text
            variant="caption"
            tone="destructive"
            className="whitespace-pre-line"
          >
            {warning}
          </Text>
        )}
        {error && (
          <Text
            variant="caption"
            tone="destructive"
            role="alert"
            className="whitespace-pre-line"
          >
            {error}
          </Text>
        )}
        {/* 두 버튼이 한 줄에 안 들어가면 확인이 위, 취소가 아래로 접힌다 */}
        <div className="mt-3 flex flex-wrap-reverse gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1"
            disabled={pending}
            onClick={() => change(false)}
          >
            취소
          </Button>
          <Button
            type="button"
            variant={variant}
            size="lg"
            className="flex-1"
            disabled={pending || blocked}
            onClick={onConfirm}
          >
            {action}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
