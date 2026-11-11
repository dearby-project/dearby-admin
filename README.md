# dearby-admin

Dearby 운영자 화면입니다. [웹](https://github.com/fixabley/dearby-web)과 같은 스택(Next.js App Router, [디자인 시스템](https://github.com/fixabley/dearby-design-system) 고정 커밋, 화면 상태 Zustand, 서버 데이터 TanStack Query)과 같은 규칙(FSD, Prettier 80, ESLint, 커밋 훅, CI)을 씁니다.

## 실행

Node 22 이상이 필요합니다(CI는 22).

```sh
npm ci                        # 디자인 시스템도 이때 받아 빌드한다
cp .env.example .env.local    # 주소를 바꿀 때만
npm run dev                   # http://localhost:3001
```

웹 개발 서버(3000)와 함께 띄울 수 있게 3001을 씁니다.

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버(3001) |
| `npm run build` · `npm start` | 운영 빌드와 실행(3001) |
| `npm run lint` | ESLint(eslint-config-next, FSD 계층 방향) |
| `npm run format` | Prettier로 모양을 고쳐 쓴다 |
| `npm run format:check` | 모양만 확인한다(CI · 커밋 훅) |
| `npm run typecheck` | Next 경로 타입을 만든 뒤 tsc 검사 |

- CI(`.github/workflows/ci.yml`)는 PR과 main 푸시에서 이 레포 전용 자체 호스트 러너(`dearby-admin` 라벨)로 npm ci, format:check, lint, typecheck, build를 돌립니다.
- 린트 · 포맷 · 커밋 훅 설정은 웹과 같습니다(웹 README "린트 · 포맷"): 한 줄 80자, 코드 파일에만 Prettier, `npm ci`의 `prepare`가 커밋 전 검사 훅(`.githooks/pre-commit`: 포맷 확인 · lint · typecheck)을 켭니다.

## 환경 변수

`.env.local`에 적습니다. 이 파일은 커밋하지 않고(`.env.example`만 커밋), 비밀 값은 레포에 두지 않습니다.

| 이름 | 기본값 | 설명 |
| --- | --- | --- |
| `API_ORIGIN` | `http://localhost:8080` | API 서버 주소(`/v1` 앞까지). 웹과 같은 서버 |
| `ADMIN_ORIGIN` | `http://localhost:3001` | 이 어드민의 주소(스킴 · 호스트 · 포트, 끝 `/` 없이). 로그인 경로(`/api/auth`)는 `Origin`이 이 값과 글자 그대로 같은 요청만 받는다 |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | 없음 | 구글 웹 OAuth 클라이언트 id(공개 값, 웹과 같은 클라이언트). 비우면 구글 버튼을 숨긴다 |
| `NEXT_PUBLIC_APPLE_SERVICES_ID` | 없음 | 애플 Services ID(공개 값, 웹과 같은 값). 비우면 애플 버튼을 숨긴다 |
| `NEXT_PUBLIC_DISCORD_CLIENT_ID` | 없음 | 디스코드 앱 Client ID(공개 값, 웹과 같은 앱). 비우면 디스코드 버튼을 숨긴다 |

- 브라우저는 같은 주소의 `/v1/*`를 부르고 Next가 `API_ORIGIN`으로 넘깁니다(`next.config.ts`의 rewrites). rewrites는 `next dev` · `next build`를 시작할 때 값을 읽으므로 운영에서는 빌드할 때 `API_ORIGIN`을 줍니다. 로그인 라우트 핸들러는 `API_ORIGIN` · `ADMIN_ORIGIN`을 실행할 때 읽습니다.
- `NEXT_PUBLIC_` 값은 빌드할 때 화면 코드에 들어갑니다. 비밀 값(디스코드 Client Secret, 애플 키)은 어드민에 두지 않고 서버에만 둡니다.

## 로그인

웹과 같은 BFF 방식으로 서버 로그인(애플 · 구글 · 디스코드, 서버 [로그인 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/auth.md))을 씁니다. 로그인 교환 · refresh · 로그아웃은 브라우저가 서버를 직접 부르지 않고 이 앱의 라우트 핸들러(`src/app/api/auth`, 웹에서 가져옴)를 거칩니다.

| 경로(모두 POST) | 하는 일 |
| --- | --- |
| `/api/auth/login/{google\|apple\|discord}` | 본문을 서버 `POST /v1/auth/{provider}`로 넘기고, 받은 refresh token은 쿠키에 넣은 뒤 `{accessToken, user}`를 돌려준다 |
| `/api/auth/refresh` | 쿠키의 refresh token으로 새 쌍을 받아 쿠키를 바꾼다. 서버가 401이면 쿠키를 지우고, 서버 오류 · 연결 실패면 쿠키를 남긴다 |
| `/api/auth/logout` | 서버의 refresh token을 무효로 하고 쿠키를 지운다 |

- 쿠키 `dearby_admin_refresh`: httpOnly, SameSite=Lax, Path=`/api/auth`(이 경로에만 실린다), 90일(서버 refresh token 수명), 운영 빌드에서 Secure. 자바스크립트는 refresh token을 보지 못합니다. 웹의 `dearby_refresh`와 이름을 나눈 것은 로컬에서 웹(3000)과 어드민(3001)을 함께 띄우면 쿠키가 포트를 가리지 않아 서로 덮기 때문입니다. 운영에서는 도메인이 달라 원래 섞이지 않습니다.
- access token(1분)은 메모리(Zustand, `entities/session`)에만 둡니다. 새로 고치면 사라지고, 처음 열 때 `/api/auth/refresh`로 다시 받습니다. 로그인해야 하는 API는 `authorizedFetch`로 부르고 401이면 refresh한 뒤 한 번만 다시 보냅니다.
- CSRF: 세 경로 모두 POST만 받고, `Origin`이 `ADMIN_ORIGIN`과 다르면 403입니다. 웹은 요청 받은 주소(`Host`)와 견주지만, 어드민은 정한 주소 하나만 받아 미리 보기 배포 같은 다른 주소에서는 로그인할 수 없습니다.
- refresh token은 쓸 때마다 바뀌어, refresh · 로그인 · 로그아웃은 Web Locks(`navigator.locks`)로 탭 사이에서도 하나씩 돕니다.
