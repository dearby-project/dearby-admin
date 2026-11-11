# Dearby 어드민 협업 기준

Dearby 운영자 화면입니다(비공개 저장소). 서버는 [dearby-server](https://github.com/fixabley/dearby-server), 부품 · 토큰은 [dearby-design-system](https://github.com/fixabley/dearby-design-system), 스택과 규칙은 [dearby-web](https://github.com/fixabley/dearby-web)을 따릅니다. 구조와 명령은 [README](README.md)에 있습니다.

## 담당

- 이 저장소는 운영자 화면, 로그인 BFF(`src/app/api/auth`), 그 문서만 맡습니다.
- 서버 API와 그 문서(`docs/api`)는 dearby-server에서 고칩니다. 화면에 필요한 API가 없거나 응답이 모자라면 서버 저장소에 이슈를 남기고, 이 저장소에서 우회하는 API를 만들지 않습니다.
- 부품 · 토큰 · 글꼴 · 다크 모드는 디자인 시스템 것을 그대로 씁니다. 없는 것만 `src/shared/ui`에 최소로 만들고, 여러 저장소가 함께 쓸 만하면 디자인 시스템에 이슈를 남깁니다.
- 웹의 화면 코드는 복사하지 않습니다. 로그인 BFF · 세션처럼 같은 방식이어야 하는 것만 가져오고, 가져온 곳을 README에 적습니다.

## 운영자 판정

- 화면은 로그인 뒤 `GET /v1/users/me`의 `roles`에 `ADMIN`이 있을 때만 그립니다(`features/auth`의 `AdminGate`). 이것은 화면 편의이고 실제로 막는 것은 서버의 401 · 403입니다. 운영자만 볼 데이터는 서버가 ADMIN으로 막는 API에서만 받습니다.
- 새 화면은 `src/app/(admin)` 아래에 둡니다. 그 밖의 경로(로그인 콜백 등)는 운영자 판정 없이 열리므로 데이터를 그리지 않습니다.
- `(admin)` 아래 서버 컴포넌트(page · layout)는 데이터를 받지 않습니다. 서버 컴포넌트가 그린 결과는 판정 전에 누구에게나 내려가기 때문입니다. 데이터는 판정 뒤 클라이언트에서 `authorizedFetch`로만 받습니다.
- access token은 메모리에만, refresh token은 httpOnly 쿠키(`/api/auth` 경로)에만 둡니다. 토큰을 `localStorage` · `sessionStorage` · 주소 · 로그에 남기지 않습니다. 디스코드 로그인의 PKCE verifier · state만 그 탭의 `sessionStorage`에 두었다가 콜백에서 꺼내며 지웁니다(웹과 같다).

## 작업 방식

- 보고 · 커밋 메시지 · 문서 · 화면 글은 한국어로 씁니다. 하이픈 · 대시는 되도록 쓰지 않고 줄바꿈 · 쌍점 · 가운뎃점으로 나눕니다(고유명사 · 명령 · 코드는 예외).
- 작업마다 이슈를 두고 PR 본문에 `Closes #번호`를 적습니다. 기능 단위로 작은 커밋을 만들고 관련 문서를 함께 묶습니다.
- 커밋 · PR에 `Co-Authored-By`나 Claude 표시 줄을 넣지 않습니다.
- 요청 밖의 기능은 만들지 않고 보고에 적습니다. 범위 안의 되돌릴 수 있는 선택은 근거를 적고 진행합니다.

## 금지

- 비밀 값(클라이언트 secret · 키 · 토큰)을 출력하거나 커밋하지 않습니다. 공개 값(`NEXT_PUBLIC_`)만 화면 코드에 들어갑니다.
- 운영 서버 · 운영 DB에 접근하지 않고 운영 환경 파일을 읽지 않습니다.
- 사용자의 로그인된 Chrome을 쓰지 않습니다. 화면 확인은 임시 프로필의 헤드리스 Chrome으로 합니다.
- `git stash`, 게시한 이력 다시 쓰기, 강제 push, 다른 저장소 폴더 수정을 하지 않습니다.

## 확인

- 바꾼 뒤 `npm run format:check` · `npm run lint` · `npm run typecheck` · `npm run build`를 돌립니다(커밋 훅과 CI가 같은 것을 돌린다).
- 자동 테스트는 사용자와 하나씩 합의하기 전에는 새로 쓰지 않습니다.
- 화면은 로컬 서버와 헤드리스 Chrome으로 ADMIN 사용자와 일반 사용자 둘 다 확인합니다(README "로컬 확인"). 실제로 돌린 확인만 통과로 적고 못 한 것은 따로 적습니다.
- 로컬 서버는 다른 세션과 겹치지 않게 compose 프로젝트 이름과 포트를 따로 잡고, 내릴 때는 포트 → PID → 작업 폴더를 확인해 그 PID만 내립니다(이름 패턴으로 끄지 않는다).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
