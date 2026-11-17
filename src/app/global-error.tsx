'use client';

import { Button, Empty, EmptyHeader, EmptyTitle } from '@dearby/design-system';
import './globals.css';

/**
 * 화면을 그리다 오류가 났을 때의 마지막 화면. 루트 레이아웃을 대신하므로 html · body를 직접 그리고,
 * Next 기본 오류 화면(system-ui)이 아니라 디자인 시스템 글꼴(Pretendard)로 그리려고 스타일을 직접 불러온다
 */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="ko">
      <body>
        <Empty>
          <EmptyHeader>
            <EmptyTitle>문제가 생겼어요</EmptyTitle>
          </EmptyHeader>
          <Button variant="mint" onClick={retry}>
            다시 시도
          </Button>
        </Empty>
      </body>
    </html>
  );
}
