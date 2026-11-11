'use client';

import type { ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  SheetHeader,
} from '@dearby/design-system';
import { restoreFocus } from './restore-focus';

/**
 * 편집 시트: 넓은 화면의 가운데 대화상자(디자인 시스템 DialogContent, 폭 480)와 시트 머리(SheetHeader: 왼쪽 제목, 오른쪽 X).
 * 웹의 넓은 화면 시트와 같은 모양이다. trigger를 주면 그 버튼이 열고 닫히면 초점이 그 버튼으로 돌아온다(Radix Trigger).
 * 닫기는 X · Esc · 바깥 누르기다. 내용이 화면보다 길면 머리 아래만 스크롤한다
 */
export function EditSheet({
  open,
  onOpenChange,
  trigger,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        showClose={false}
        aria-describedby={undefined}
        onCloseAutoFocus={restoreFocus}
        className="w-[480px] max-w-[calc(100vw-32px)] rounded-[24px] px-6 pb-6 pt-3"
      >
        <SheetHeader title={title} />
        {/* 스크롤 영역을 좌우 여백까지 넓혀 입력 칸의 초점 테두리가 잘리지 않게 한다 */}
        <div className="-mx-6 min-h-0 overflow-y-auto px-6 pt-2">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
