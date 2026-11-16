# dearby-admin

Dearby 운영자 화면입니다. [웹](https://github.com/fixabley/dearby-web)과 같은 스택(Next.js App Router, [디자인 시스템](https://github.com/fixabley/dearby-design-system) 고정 커밋, 화면 상태 Zustand, 서버 데이터 TanStack Query)과 같은 규칙(FSD, Prettier 80, Oxlint, 커밋 훅, CI)을 씁니다.

## 실행

Node 26 이상이 필요합니다(`package.json`의 `engines.node`가 `>=26`). 운영(Vercel)은 이 조건을 만족하는 판 가운데 Vercel이 제공하는 가장 높은 major를 쓰고, CI는 그와 같이 움직이도록 가장 높은 LTS(`lts/*`)의 최신 패치를 받습니다.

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
| `npm run lint` | Oxlint(`.oxlintrc.json`: Next · React 훅 · React 컴파일러 · 접근성 · TypeScript 규칙, FSD 계층 방향) |
| `npm run format` | Prettier로 모양을 고쳐 쓴다 |
| `npm run format:check` | 모양만 확인한다(CI · 커밋 훅) |
| `npm run typecheck` | Next 경로 타입을 만든 뒤 tsc 검사 |

- CI(`.github/workflows/ci.yml`)는 PR과 main 푸시에서 이 레포 전용 자체 호스트 러너(`dearby-admin` 라벨)로 npm ci, format:check, lint, typecheck, build를 돌립니다.
- 린트 · 포맷 · 커밋 훅 설정은 웹과 같습니다(웹 README "린트 · 포맷"): 한 줄 80자, 코드 파일에만 Prettier, `npm ci`의 `prepare`가 커밋 전 검사 훅(`.githooks/pre-commit`: 포맷 확인 · lint · typecheck)을 켭니다.

## 환경 변수

`.env.local`에 적습니다. 이 파일은 커밋하지 않고(`.env.example`만 커밋), 비밀 값은 레포에 두지 않습니다. 운영 값은 공개 값(`NEXT_PUBLIC_`)까지 모두 Vercel 프로젝트의 환경 변수(Production)에 둡니다(2026-11-11 결정).

| 이름 | 기본값 | 설명 |
| --- | --- | --- |
| `API_ORIGIN` | `http://localhost:8080` | API 서버 주소(`/v1` 앞까지). 웹과 같은 서버 |
| `ADMIN_ORIGIN` | 개발 `http://localhost:3001`, 운영 빌드는 없음 | 이 어드민의 주소(스킴 · 호스트 · 포트). 로그인 경로(`/api/auth`)는 `Origin`이 이 값(URL로 맞춘 origin)과 같은 요청만 받는다. 운영 빌드에서 비었거나 주소 모양이 아니면 로그인 · refresh · 로그아웃이 모두 403이고 서버 로그에 남는다 |
| `NEXT_PUBLIC_WEB_ORIGIN` | 없음 | 웹 주소(끝 `/` 없이, 공개 값). 신고 목록에서 대상으로 가는 링크(프로필은 `/users/{핸들}`)에 쓴다. 비우면 링크 없이 이름만 보인다 |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | 없음 | 구글 웹 OAuth 클라이언트 id(공개 값, 웹과 같은 클라이언트). 비우면 구글 버튼을 숨긴다 |
| `NEXT_PUBLIC_APPLE_SERVICES_ID` | 없음 | 애플 Services ID(공개 값, 웹과 같은 값). 비우면 애플 버튼을 숨긴다 |
| `NEXT_PUBLIC_DISCORD_CLIENT_ID` | 없음 | 디스코드 앱 Client ID(공개 값, 웹과 같은 앱). 비우면 디스코드 버튼을 숨긴다 |
| `NEXT_PUBLIC_BRANDFETCH_CLIENT_ID` | 없음 | Brandfetch Logo API 클라이언트 id(공개 값, 웹과 같은 값). 비우면 조직 썸네일의 홈페이지 도메인 로고 단계를 건너뛴다 |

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
- access token(1분)은 메모리(Zustand, `entities/session`)에만 둡니다. 새로 고치면 사라지고, 처음 열 때 `/api/auth/refresh`로 다시 받습니다. 로그인해야 하는 API는 `authorizedFetch`로 부르고 401 · 403이면 refresh한 뒤 한 번만 다시 보냅니다(403도 다시 보내는 것은 ADMIN을 받은 직후의 토큰에 역할이 아직 없을 수 있어서다. refresh는 지금 DB의 역할로 새 토큰을 준다).
- CSRF: 세 경로 모두 POST만 받고, `Origin`이 `ADMIN_ORIGIN`과 다르면 403입니다. 웹은 요청 받은 주소(`Host`)와 견주지만, 어드민은 정한 주소 하나만 받아 미리 보기 배포 같은 다른 주소에서는 로그인할 수 없습니다.
- refresh token은 쓸 때마다 바뀌어, refresh · 로그인 · 로그아웃은 Web Locks(`navigator.locks`)로 탭 사이에서도 하나씩 돕니다.
- 로그인 화면은 애플 · 구글 · 디스코드 버튼만 있습니다(`features/auth`의 `LoginOptions`, 순서 · 문구 · 크기는 웹 로그인 시트와 같다). 애플 · 구글 버튼은 그 회사 스크립트가 그리고 nonce(`POST /v1/auth/{apple|google}/nonce`)는 버튼을 그릴 때 받습니다. 웹의 구글 One Tap은 두지 않습니다. 디스코드는 PKCE로 디스코드 화면을 다녀와 `/auth/discord/callback`에서 마칩니다.
- 클라이언트 id 환경 변수가 비었거나 서버가 그 제공자를 꺼 두면(503 `PROVIDER_DISABLED`) 버튼을 숨깁니다. 모두 숨으면 "지금은 로그인할 수 없어요"입니다.

### 운영자 판정

- 운영자 화면은 모두 `src/app/(admin)` 아래이고 그 레이아웃이 `AdminGate`(`features/auth`)로 감쌉니다. 로그인 콜백(`/auth/discord/callback`)과 BFF만 이 밖에 있습니다.
- 로그인하지 않았으면 로그인 버튼만 그립니다. 로그인했으면 `GET /v1/users/me`의 `roles`(토큰이 아니라 지금 DB의 역할)에 `ADMIN`이 있을 때만 셸과 화면을 그리고, 없으면 "운영자만 들어올 수 있어요"와 로그아웃만 그립니다. 판정이 끝나기 전에는 화면을 그리지 않아 화면의 API 요청도 나가지 않습니다.
- 이 판정은 화면 편의입니다. 화면 코드(자바스크립트)는 누구나 받을 수 있고, `/v1/*` rewrites는 웹처럼 서버 API를 그대로 넘깁니다. 운영자만 볼 데이터와 쓰기는 서버가 ADMIN으로 막습니다(401 · 403). 판정 뒤 화면이 refresh한 뒤에도 받은 403은 "권한을 확인하지 못했어요. 새로 고친 뒤 다시 시도해 주세요"로 알립니다. `(admin)` 아래 서버 컴포넌트는 데이터를 받지 않습니다(그린 결과가 판정 전에 누구에게나 내려간다).
- 역할은 1분이 지난 뒤 창으로 돌아올 때 다시 읽어, 그 사이 ADMIN이 빠졌으면 화면을 닫습니다. 다시 읽다 연결 실패 · 5xx면 앞서 받은 역할로 화면을 그대로 둡니다(열린 시트의 입력을 지키려고). USER 역할 없이 ADMIN만 있는 계정은 `/v1/users/me`가 403이라 막힌 화면입니다. 막힌 화면이 되면 앞서 불러온 데이터를 메모리에서도 버립니다. 로그인한 사용자가 바뀌면(로그아웃 · 다른 계정) 불러온 데이터를 모두 버립니다.
- 운영자 지정은 서버 DB에서 합니다(서버 조직 API "공통": `insert into user_roles (user_id, role) values ('<사용자 id>', 'ADMIN');`). `USER` 역할도 있어야 합니다(`GET /v1/users/me`가 USER로 막혀 있다). access token의 역할은 발급할 때 넣으므로 지정한 뒤 어드민을 새로 고쳐야(refresh) 쓰기가 됩니다.

## 구조(FSD)

```
src/
  app/        Next 경로만(레이아웃 · 페이지 · 공급자 · 로그인 BFF). 운영자 화면은 (admin) 묶음 아래
  views/      화면(FSD의 pages 계층, Next의 pages와 겹치지 않게 views)
  views/      categories · organizations · organization-detail · unverified-organizations · programs · program-detail · activities · activity-editor · timetable-editor · participants · participant-detail · assignments · assignment-submissions · discord-callback
  widgets/    admin-shell: 왼쪽 메뉴와 내용 칸
  features/   auth: 로그인 버튼 · 디스코드 콜백 · 운영자 판정(AdminGate) · 로그아웃,
              edit-category: 분류(직무 · 직급) 만들기 · 고치기 시트와 지우기,
              edit-organization-rank: 직급 노드 고르기 시트(종류 기본값 · 조직에 붙이기)와 기본값 비우기 · 직급 떼기,
              edit-organization: 조직 만들기 · 고치기 시트(이름 · 상위 조직 · 로고 업로드 · 브랜드 색 · 첫 글자),
              review-organization: 미확인 조직 확인하기 · 합치기 시트 · 지우기,
              edit-program: 프로그램 만들기 · 고치기 시트(여는 조직 검색 · 종류 · 태그 · 커버 · 로고 · 소개 세 칸),
              manage-program: 프로그램 숨기기 · 숨김 풀기 · 지우기,
              edit-activity: 활동 편집기(기본값 · 참여 방식 · 일정 · 구분과 덮어쓰기 · 충돌 경고),
              manage-activity: 활동 모집 닫기 · 다시 열기 · 지우기,
              edit-timetable: 시간표 편집기(기본 보기 · 섹션별 항목 · 대상 트랙 · 겹침 검사),
              decide-selection: 신청자 목록과 선발 결과(방식 · 단계 보기 · 여럿 표시 · 발표 미리 세기) · 수료,
              assign-tracks: 신청자의 트랙과 배정 구분 고르기, edit-questions: 지원서 질문 절,
              edit-related-activity: 관련 활동 고르기 · 지우기, toggle-contact-share: 참가자 목록 연락처 공유 켜기,
              edit-chapters: 챕터 절(이름 · 순서 · 속한 일정, 통째로 저장), edit-assignment: 과제 만들기 · 고치기 시트와 지우기
  entities/   session: 로그인 상태 · refresh · 토큰 붙인 호출 · 지금 역할(GET /v1/users/me),
              category: 직무 · 직급 나무 API(종류를 받는 한 벌) · 펼치기 · 순서, organization: 목록(이름 검색 · 갈래 조건) · 하위 목록 · 나무의 가지(하위 조직 이어 받기) · 미확인 목록 · 상위 조직 · 합칠 대상 검색 · 상세 · 쓰기 · 로고 업로드 API,
              organization-rank: 종류 기본값 · 직급을 붙인 조직(개요) · 조직에서 쓸 직급 조회 · 붙이기 · 떼기 API,
              program: 목록 · 상세 · 쓰기 · 숨기기 · 태그 사전 · 커버 · 로고 업로드 API, 썸네일(프로그램 로고, 없으면 OrganizationLogo),
              activity: 전체 목록(운영자용 조건) · 프로그램별 목록 · 상세 · 쓰기 · 닫기 API, 관련 활동 · 연락처 공유 켜기 API, 기간 표기,
              timetable: 활동의 시간표 조회 · 통째로 바꾸기 API,
              participant: 신청자 목록 · 한 사람 · 트랙 정하기 · 선발 방식 · 표시 · 발표 · 수료 API, application-form: 지원서 질문 조회 · 통째로 바꾸기 API,
              assignment: 챕터 조회 · 통째로 바꾸기, 과제 목록 · 쓰기, 제출 현황 API와 오류 문장
  shared/     api: fetch 감싼 함수 · 오류 문장, lib: PKCE · GIS · 화면 모드,
              ui: 목록 표 · 상세 · 편집 시트 · 확인 대화상자 · 화면 머리 · 경로 · 고르기 칸 · 불러오기 · 편집기 틀(묶음 카드 · 줄 버튼 · 초점 옮기기) · 날짜와 시각 칸
```

- 웹에서 가져온 것(같은 방식이어야 해서): 로그인 BFF(`src/app/api/auth`), `entities/session`(세션 · refresh · `authorizedFetch`), 애플 · 구글 버튼과 디스코드 PKCE 흐름(`features/auth`의 `AppleButton` · `GoogleButton` · `lib/apple-id` · `model/discord` · `model/errors`, 구글은 One Tap을 뺀 판), `shared/lib`의 `pkce` · `gis`(로그인 부분만) · `use-is-dark`, `shared/ui`의 `LoadingRegion` · `LoadError`, `ConfirmDialog` 모양. 설정 파일과 `package-lock.json`도 웹 것입니다.

- 계층은 아래로만 참조합니다: shared < entities < features < widgets < views < app. 위 계층을 `@/`로 부르면 Oxlint가 막습니다(`.oxlintrc.json`의 `overrides`).
- 조각마다 `index.ts`로 바깥에 쓸 것만 내보냅니다.
- 부품 · 토큰 · 글꼴 · 다크 모드는 디자인 시스템 것을 그대로 씁니다. 디자인 시스템에 없는 것만 `shared/ui`에 최소로 둡니다: 목록 표(`DataTable`, 표 부품이 없다), 상세(`DetailList`), 화면 머리(`PageHeader`). 편집 시트(`EditSheet`)와 확인 대화상자(`ConfirmDialog`)는 디자인 시스템 `Dialog` · `SheetHeader`를 조립한 것이고 웹의 넓은 화면 시트 · 확인 대화상자와 같은 모양입니다.
- 화면 모드는 시스템 설정만 따릅니다(`shared/lib`의 `ThemeScript` · `ThemeSync`가 문서 루트에 `.dk`를 붙이고 뗀다). 웹의 화면 모드 고르기는 두지 않았습니다.

### 화면 틀

- 넓은 화면 중심입니다(`widgets/admin-shell`). 왼쪽 메뉴(220, 화면 높이에 붙어 있음) · 오른쪽 내용(최대 1200). 768보다 좁으면 메뉴가 위로 올라가 가로로 넘깁니다. 맨 앞에 키보드용 "본문으로 건너뛰기"가 있습니다.
- 메뉴: 조직 · 프로그램 · 활동 · 분류 · 승인 · 신고 · 문의 · 필터 구성. 화면이 있는 분류(`/categories`, 직무 · 직급 탭) · 조직(`/organizations`) · 프로그램(`/programs`) · 활동(`/activities`) · 신고 · 문의만 켜고, 나머지는 누를 수 없게 흐리게 두며 화면 읽기에는 "준비 중"을 함께 읽힙니다. 줄 모양은 디자인 시스템 `Sidebar.NavItem`과 같은 값이고(그 부품은 링크 주소 · 비활성을 받지 않아 직접 그린다), 지금 화면은 `aria-current="page"`입니다. 메뉴 아래에 로그아웃이 있습니다.
- 화면마다 맨 위에 `PageHeader`(h1과 화면 액션)를 둡니다. 시트 · 대화상자는 연 버튼(Radix Trigger)으로 초점을 돌리고, 그 버튼이 사라졌으면(지움 · 합침) 화면 제목으로 옮깁니다(`restoreFocus`).
- 첫 화면(`/`)은 아직 따로 없어 분류로 보냅니다.

## 분류(직무 · 직급)

`/categories`(메뉴 "분류"). 서버 [직무 분류 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/job-category.md)와 [직급 분류 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/rank-category.md)를 씁니다(`entities/category`, `features/edit-category`, `views/categories`). 2026-11-12 사용자 결정으로 "직무 | 직급" 탭을 두었습니다.

- 두 API는 경로(`/v1/job-categories` · `/v1/rank-categories`)와 오류 code만 다르고 모양이 같아 분류 종류(`CategoryKind`: `job` · `rank`)를 받는 한 벌로 다룹니다. 직급은 맨 위 갈래(정부기관 · 회사 · 대학교 · 학교 · 동아리) 아래 직급들이고, 현직업으로 고른 사람이 있으면(`RANK_CATEGORY_IN_USE`)나 조직 · 종류 기본값에 붙었으면(`RANK_CATEGORY_ATTACHED`) 지울 수 없습니다.
- 탭(분할 전환, 디자인 시스템에 탭 부품이 없어 처리 상태 거르기와 같은 `ToggleGroup`)은 주소 쿼리에 남습니다: 직무는 기본이라 쿼리가 없고 직급은 `/categories?kind=rank`입니다. 탭을 바꾸면 기록이 쌓여 뒤로 가기로 돌아가고, 모르는 값은 직무입니다. 종류마다 나무를 따로 받아 캐시하고, 쓰고 나면 그 종류의 나무만 다시 받습니다. 화면 머리는 "분류"로 고정입니다(메뉴도 같은 이름).
- 나무(`GET /v1/{job,rank}-categories`)를 표 하나로 펼칩니다: 형제는 서버 순서(순서 · 한국어 이름), 아래 분류는 깊이마다 24 들여 쓰고 화면 읽기에는 "백엔드, 개발 아래"처럼 위 분류를 함께 읽힙니다. 칸은 이름(한국어) · 영어 이름 · 별칭(검색용 다른 이름, 쉼표로 이어 보임) · 순서 · 동작입니다.
- 이름은 응답의 `name`(요청의 `Accept-Language`로 고른 글)이 아니라 언어마다의 글 `names`를 그립니다. 영어가 없으면 "없음"입니다.
- 만들기: 화면 머리의 "만들기"(맨 위 단계)나 줄의 "아래에 추가"(그 분류 아래)가 편집 시트를 엽니다. 칸은 한국어 이름(필수) · 영어 이름(선택) · 부모 분류 · 순서 · 별칭(선택, 한 줄에 하나, 20개 · 30자까지)이고, 이름은 서버 규칙대로 30자까지 받습니다. 순서는 처음에 그 부모 아래 맨 뒤(형제 가운데 가장 큰 순서 + 1)이고, 손대지 않았으면 부모를 바꿀 때 따라갑니다.
- 고치기: 줄의 "고치기"가 같은 시트를 지금 값으로 엽니다. 서버가 전체 바꾸기(`PUT`)라 늘 모든 칸을 보냅니다. 부모 고르기에서는 자기 자신과 그 아래 분류를 뺍니다(순환). 부모는 "개발 › 백엔드"처럼 맨 위부터의 이름으로 보입니다.
- 지우기: 줄의 "지우기"가 확인 대화상자(빨강 채움)로 한 번 묻습니다.
- 안내: 409 `JOB_CATEGORY_NAME_TAKEN` · `RANK_CATEGORY_NAME_TAKEN` "같은 부모 아래에 같은 한국어 이름이 있어요", `HAS_CHILDREN` "아래 분류가 있어 지울 수 없어요…", `JOB_CATEGORY_IN_USE`(직무) "현직업이나 희망 직무로 고른 사람이 있어 지울 수 없어요", `RANK_CATEGORY_IN_USE`(직급) "현직업으로 고른 사람이 있어 지울 수 없어요", `RANK_CATEGORY_ATTACHED`(직급) "종류 기본값이나 조직에 붙어 있어 지울 수 없어요"와 개요에서 찾은 붙은 곳(종류 기본값 이름 · 조직 이름 세 곳까지, 더 있으면 "외 n곳")과 "먼저 비우거나 떼어 주세요". 400(형식 · 없는 부모 · 순환)은 서버 안내(예: "자기 자신이나 그 아래 분류를 부모로 고를 수 없습니다")를 그대로 보이고, 400 · 404면 나무가 바뀌었을 수 있어 목록을 다시 불러옵니다.
- 별칭은 저장할 때 늘 함께 보냅니다(서버 PUT은 빼면 기존 별칭을 유지하므로, 비우려면 `[]`를 보내야 합니다). 빈 줄은 버리고 중복은 서버가 정리합니다.
- 순서를 끌어 옮기기 · 위아래 버튼은 두지 않았습니다(순서 칸 하나로 고친다).

### 조직에서 쓸 직급(직급 탭 윗부분)

서버 [직급 분류 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/rank-category.md) "조직에서 쓸 직급"(2026-11-12 사용자 결정, dearby-server#231)을 씁니다(`entities/organization-rank`, `features/edit-organization-rank`). 조직은 자기에게 붙인 직급 › 상위 조직에 붙인 직급(가까운 것부터) › 자기 종류의 기본값 차례로 쓰고, 고른 노드 아래 분류를 모두 씁니다.

- 직급 탭에서만 개요(`GET /v1/organization-rank-categories`)를 받아 나무 위에 표 둘을 둡니다. "종류 기본값"은 다섯 종류(정부기관 · 회사 · 대학교 · 학교 · 연합동아리, 학교는 학교 갈래가 대학교인지로 둘)마다 기본 직급과 "바꾸기 · 정하기" · "비우기"이고, "직급을 붙인 조직"은 조직(상세 링크) · 직급 · "떼기"입니다(붙인 조직의 순서를 서버가 정하지 않아 이름 순). 비우기 · 떼기는 확인 대화상자(기본 색, 되돌릴 수 있다)로 한 번 묻습니다.
- 직급 이름은 개요 · 조회 응답의 `name`이 `Accept-Language`(브라우저 언어)로 고른 글이라 쓰지 않고, 직급 나무에서 id로 찾은 한국어 경로("회사 › 사원")를 그립니다(같은 이름이 갈래마다 있어 경로로 가른다). 나무에 없으면 응답 `name`으로 대신합니다.
- 고르기 시트는 직급 나무를 펼친 목록(어느 깊이든)에서 이름 · 영어 이름 · 별칭 · 경로에 든 글자로 거르고, 고른 뒤 "적용하기"로 확정합니다(고른 것이 지금 값과 같으면 적용 불가). 목록은 처음에 열려 있고 Esc는 목록만 접습니다(한 번 더 누르면 시트가 닫힘).
- 조직 상세(`/organizations/{id}`)에는 "종류 · 학교 세부" 다음에 "직급" 줄이 있습니다: 지금 쓰는 직급의 뿌리 노드 경로와 출처(이 조직에 붙임 · "삼성에 붙인 직급을 물려받아요"(상위 조직 링크) · 종류 기본값), 쓸 것이 없으면 까닭(종류를 모름 · 그 종류의 기본값이 비어 있음). 붙이기 · 바꾸기는 확인된 조직만(미확인 조직은 합치면 붙인 직급이 함께 지워져 둘 이유가 없다), 떼기는 이 조직에 붙인 것이 있을 때만 보입니다. 이 조회는 공개 API지만 조직을 받은 뒤에만 부릅니다.
- 조직 쓰기(고치기 · 합치기 · 지우기) 뒤에는 조직 쿼리와 함께 직급 조회도 다시 받습니다(`RANK_KEY`가 조직 쿼리 키 아래, 종류 · 상위 조직이 바뀌면 출처가 바뀐다). 직급 쓰기 뒤에는 개요와 열어 본 조직의 쓸 직급을 모두 다시 받습니다(상위에 붙이면 아래 조직 모두 바뀐다).

## 조직 관리

`/organizations`(메뉴 "조직"), `/organizations/{id}`. 서버 [조직 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/organization.md)와 [업로드 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/uploads.md)를 씁니다(`entities/organization`, `features/edit-organization`, `views/organizations` · `views/organization-detail`).

- 목록: 확인된 조직을 이름 순으로 50개씩(`GET /v1/organizations`). 왼쪽(`lg` 이상, 좁은 화면은 위에서 줄바꿈하는 칩)에 갈래 나무: 전체 · 기업 · 학교(대학교 · 고등학교 · 중학교 · 초등학교 · 기타) · 정부기관 · 동아리, 마디마다 최상위 조직 수(`totalCount`, `useOrganizationCounts`)를 보입니다. 기업 · 학교 · 정부기관 · 동아리는 DB의 조직 행이 아니라 이 화면의 맨 위 마디입니다(행으로 두면 상위 사슬 · 로고 이어 쓰기 · 현직업 표시가 "기업 › 삼성"처럼 오염된다, 2026-11-12 사용자 요청). 전체는 종류를 모르는(`kind` 없음) 조직까지 보는 마디입니다. 갈래는 서버 조건 `kind`(학교 · 회사 · 정부기관 · 연합동아리)와 `schoolCategory`(`HIGHER_EDUCATION` 대학교 · `HIGH` · `MIDDLE` · `ELEMENTARY` · `OTHER` 기타)로 보냅니다(`views/organizations/model/categories.ts`).
  - 나무: 검색어가 없으면 `topLevel=true`로 갈래의 최상위 조직만 받습니다(기업집단과 그룹 밖 회사, 대학교 본체, 맨 위 기관). `childCount`가 있는 줄은 앞의 화살표로 펼쳐 `GET /v1/organizations/{id}/children`을 50개씩 받아 한 단계 들여 보이고(기업집단 › 소속 회사, 대학교 › 대학원 · 단과대학 › 학과 · 기관 › 하위 기관), 더 있으면 "더 보기"로 다음 쪽을 이어 붙입니다(`useOrganizationBranch`, 줄마다 서버 호출 하나). 하위가 또 있으면 같은 방법으로 더 펼칩니다. 화면 머리의 수는 "최상위 n개"입니다.
  - 검색: 이름 찾기는 서버 검색(`?q=`, 입력을 250ms 멈추면 보내고 첫 쪽으로 돌아갑니다. 이름이 검색어로 시작하는 조직이 앞)이고 갈래 안에서만 찾습니다. 검색 중에는 `topLevel` 없이 평평한 목록이고 줄 앞에 상위 사슬(`ancestorNames`, "서울대학교 › 공과대학 › 컴퓨터공학부")을 붙이며 펼침 화살표는 없습니다.
  - 기업집단(`isBusinessGroup`)은 이름 옆에 "그룹" 배지(디자인 시스템 `Badge` mint, 브랜드 옅은 채움)를 붙여 같은 이름의 회사("카카오" 그룹과 "카카오 › 카카오" 회사)와 구분합니다. 지역(`region`, "경기 수원시")이 있으면 이름 아래 둘째 줄에 흐리게 보여 같은 이름의 학교를 가릅니다(고르기 후보 · 합치기 후보 · 하위 조직 표도 같음, 이전 서버는 칸이 없어 줄이 없다). 하위 조직이 있으면 "하위 n곳"을 줄 끝에 흐리게 보입니다.
  - 주소 쿼리: 고른 갈래는 `?kind=COMPANY` 또는 `?schoolCategory=HIGH`(둘 중 하나, 전체는 없음), 최상위 목록의 쪽은 `&page=3`(1부터, 첫 쪽은 없음), 펼친 조직은 `&open=id&open=id`(되풀이, UUID 모양만 받음)로 남아 새로 고침 · 공유 · 뒤로 가기에 유지됩니다(`views/organizations/model/query.ts`). 갈래를 바꾸면 쪽과 펼친 조직은 비웁니다. 갈래 바꾸기는 기록에 쌓고(`pushState`) 펼치기 · 접기 · 쪽 넘기기는 쌓지 않습니다(`replaceState`): 둘 다 `window.history`로 바꾸면 Next가 `useSearchParams`에 맞춰 주므로 서버를 다시 부르지 않습니다(`router.push`는 쿼리가 바뀐 경로를 서버에 다시 요청할 수 있다). 검색어와 검색 결과의 쪽은 주소에 두지 않습니다. 주소 읽기가 필요해 화면은 `Suspense` 안에서 그립니다.
  - 하위 조직(`/children`)에는 갈래 조건이 없어, 상위와 종류가 다른 조직(예: 정부기관 아래의 회사)은 자기 갈래의 최상위에 나오지 않고 상위 아래나 전체 · 검색으로만 닿습니다(서버 계약 그대로). 펼침은 쪽을 넘기거나 접어도 `open`에 남아 다시 펼치면 아래 펼침이 복원되고, 지금 갈래를 다시 누르면 아무것도 바뀌지 않습니다.
  - 펼침 단추의 화면 읽기 이름은 "OO 하위 조직 12곳"으로 고정하고 상태는 `aria-expanded`로 알립니다. 가지의 줄은 이름 뒤에 ", 위 조직 › … 아래"를 화면 읽기에만 읽히고(분류 화면과 같다), "더 보기"가 마지막 쪽을 받아 사라지거나 "다시 시도"가 성공하면 초점은 새로 붙은 첫 줄의 링크로 갑니다. 더 보기가 쪽을 받다 실패하면 "다시 시도"는 그 쪽을 다시 받습니다(첫 쪽이면 처음부터). 가지의 불러오는 중은 화면 읽기에 "하위 조직 불러오는 중"으로 들리고, 가지와 갈래 개수는 30초 안에는 창으로 돌아와도 다시 받지 않습니다(쓰기 뒤에는 바로 다시 받음). 좁은 화면(`sm` 미만)은 들여쓰기 한 단계가 12px입니다. 더 보기 사이에 쪽 경계가 밀려 같은 조직이 두 번 와도 한 번만 그리고, 위에 이미 있는 조직(다른 운영자가 그사이 옮겨 생긴 순환)은 다시 펼치지 않습니다.
  - 줄을 누르면 상세, 줄 끝에 지우기(하위 조직이 있으면 서버가 409 `HAS_CHILDREN`). 화면 머리에 만들기와 미확인 조직 링크.
- 상세: 상위 조직 경로(눌러 이동), 확인 여부, 상위 조직 · 로고 · 브랜드 색 · 첫 글자와 값이 있는 새 칸(종류 · 학교 세부 · 홈페이지 · 도로명 · 지번 주소 · 좌표 · 식별 번호 · 연도별 표시, 빈 칸은 줄을 두지 않음), 하위 조직 표(20개씩 쪽 넘김)와 "하위 조직 만들기"(상위 조직이 채워진 만들기 시트). 미확인 조직이면 확인하기 · 합치기를 함께 두고 하위 조직은 없습니다. 지우거나 합치면 목록으로 돌아갑니다.
- 썸네일 순서: `logoUrl` → `autoIconUrl`(서버가 홈페이지에서 받아 둔 정사각 아이콘, 없으면 상위 조직의 것) → 회사(`kind` `COMPANY`)만 `homepageDomain`의 Brandfetch 로고(학교 · 기관 · 동아리는 홈페이지가 교육청 같은 공용 주소라 엉뚱한 로고가 와서 건너뜀, hotlink `https://cdn.brandfetch.io/{도메인}/fallback/404/icon?c={NEXT_PUBLIC_BRANDFETCH_CLIENT_ID}`(Brandfetch 문서의 `fallback/404`: 로고가 없으면 대체 그림 대신 404를 받는다. 서버 문서의 주소 모양에는 이 구간이 없다), 이미지를 못 불러오면 다음, 클라이언트 id가 비면 건너뜀. 내려받거나 캐시하지 않음) → 종류 아이콘(학교 · 회사 · 정부기관 · 연합동아리) → 첫 글자. 회사 · 정부기관 아이콘은 디자인 시스템에 없어 `entities/organization/ui/KindIcon.tsx`에서 같은 선 굵기로 그립니다.
- 만들기 · 고치기: 이름 · 상위 조직 · 로고 · 브랜드 색(`#RRGGBB`) · 첫 글자와 종류 · 학교 세부(종류가 학교일 때: 단위, 본체만 학교 종류 · 설립 · 의학 계열 모름/있음/없음) · 홈페이지 도메인(스킴 · 경로 · 대문자는 정리, 한글은 퓨니코드) · 도로명 · 지번 주소 · 위도 · 경도(함께) · 식별 번호(출처마다 하나, 출처 × 값이 다른 조직과 겹치면 409 `IDENTIFIER_TAKEN` 안내) · 연도별 표시(종류 · 연도 · 출처 주소). 계약에 없는 칸(소개 등)은 두지 않습니다.
  - PUT은 새 칸 가운데 처음 값과 달라진 것만 보냅니다(`features/edit-organization/model/detail.ts`). 빠진 칸은 서버가 그대로 두고 `null`을 보내면 지우며, `identifiers`는 `null`이나 빈 목록이 모두 지웁니다. 목록은 통째로 바뀌므로 저장 사이에 가져오기가 더한 번호는 지워집니다.
  - 상위 조직: 확인된 조직을 서버에서 이름으로 찾습니다(20개씩 첫 쪽, 더 있으면 개수를 알리고 이름을 더 입력하게 함). 자기 자신은 뺍니다. 고른 뒤 버튼과 후보 줄은 "상위 › 이름"이고 기업집단이면 "그룹" 배지가 붙습니다(`OrganizationName`, 버튼은 넘치면 상위 사슬부터 말줄임). 상세의 "하위 조직 만들기"는 상세의 상위 사슬(`ancestors`)과 식별 번호(`FTC_BUSINESS_GROUP_CODE`)로 상위 조직의 사슬 · 그룹 여부를 채웁니다. 고치기를 열 때의 처음 값은 상세의 상위 사슬 요약이라 기업집단 여부가 없어 배지가 없고, 다시 고르면 붙습니다(서버 `ancestors`에 `isBusinessGroup`이 없다). 하위 조직을 상위로 고르는 것은 서버가 400으로 막고 그 안내를 보입니다.
  - 로고: 파일(png · jpeg · webp, 2MB)을 고르면 저장할 때 `POST /v1/uploads` → 저장소로 `PUT` → `logoUploadId`로 보냅니다(`logoUrl`과 함께 보내지 않음). 고르지 않으면 저장된 `logoUrl`을 그대로 다시 보내고, 상위 조직 로고를 이어 쓰는 조직(`logoInherited`)은 `null`을 보내 계속 이어 씁니다. 서버에 저장소 설정이 없으면(503 `STORAGE_DISABLED`) "지금은 로고를 올릴 수 없어요"입니다. 로고가 없으면 첫 글자 대신 조직 아이콘을 보입니다.
- 지우기: 확인 대화상자. 하위 조직(`HAS_CHILDREN`) · 프로그램(`HAS_PROGRAMS`) · 현직업(`HAS_CURRENT_JOBS`)이 있으면 서버가 409로 막고 이유를 보입니다.

## 미확인 조직

`/organizations/unverified`(메뉴 "조직"). 서버 [조직 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/organization.md) "미확인 조직"의 운영자 보기 · 확인 · 합치기를 씁니다(`entities/organization`, `features/review-organization`, `views/unverified-organizations`). 확인된 조직의 만들기 · 고치기는 위 "조직 관리"에 있고, 이 목록의 조직 이름은 그 상세로 이어집니다.

- 목록: `GET /v1/organizations?verified=false`를 이름 순으로 50개씩 보이고 화면 머리에 전체 수, 아래에 이전 · 다음을 둡니다. 처리해서 마지막 쪽이 비면 남은 마지막 쪽을 보입니다. 다른 쪽을 받는 동안은 앞 쪽을 보이며 불러오는 중으로 알리고, 끝 쪽의 이전 · 다음은 `disabled` 대신 `aria-disabled`로 막아, 누른 버튼에 초점이 그대로 남습니다.
- 확인하기: `PATCH /v1/organizations/{id} {"verified": true}`. 되돌리지 않으므로(확인하면 공개 목록에 나온다) 확인 대화상자로 한 번 묻습니다.
- 합치기: 편집 시트에서 대상 조직을 고르고 "합치기"(빨강 채움)로 `DELETE /v1/organizations/{id}?mergeInto={대상 id}`를 보냅니다. 대상은 확인된 조직과 다른 미확인 조직 모두이고 묶음으로 나눠 보입니다. 고르면 합칠 조직 · 대상을 상세로 보입니다.
  - 이름이 같은 조직을 가리도록 후보와 대상 줄에 상위 사슬(`ancestorNames`)과 확인 여부(묶음)를 보입니다. 시트를 열면 검색 칸에 초점이 갑니다.
  - 후보는 서버 이름 검색(`?q=`)으로 확인된 조직과 미확인 조직을 각각 20개씩 받습니다(옛 1000개 상한 없음). 입력을 멈추면 다시 찾고, 더 있으면 이름을 더 입력하게 안내합니다. 처리한 뒤에는 다음에 열 때 다시 받습니다.
- 지우기: 확인 대화상자(빨강 채움)로 묻고 `DELETE /v1/organizations/{id}`. 현직업으로 고른 사람이 있으면 409 `HAS_CURRENT_JOBS` "현직업으로 고른 사람이 있어 지울 수 없어요. 다른 조직으로 합쳐 주세요"입니다.
- 400(확인된 원본 · 없는 대상 · 같은 조직)은 서버 안내를 그대로, 404는 "이미 처리된 조직이에요"이고, 둘 다 다른 운영자가 먼저 처리했을 수 있어 목록을 다시 불러옵니다. 성공하면 목록을 다시 받은 뒤 대화상자 · 시트를 닫고 토스트로 알립니다(다시 받은 뒤 닫아야 처리한 줄이 이미 없어 초점이 화면 제목으로 간다). 분류도 같습니다.

## 프로그램 관리

`/programs`(메뉴 "프로그램"), `/programs/{id}`. 서버 [프로그램 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/program.md)와 [업로드 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/uploads.md)를 씁니다(`entities/program`, `features/edit-program` · `features/manage-program`, `views/programs` · `views/program-detail`).

- 목록: `GET /v1/programs`의 운영자용 조건(`includeHidden=true` · `includeLinkOnly=true`, 서버 프로그램 API "운영자용 목록")으로 숨긴 · 링크 전용 · 연 사람이 탈퇴한 프로그램까지 모두 이름 순 50개씩 보입니다. 이름 찾기는 서버 `q`(치는 동안 0.25초 기다린다, 100자까지), 여는 쪽 거르기는 전체 · 조직 · 사용자(`host`)이고, 바꾸면 첫 쪽으로 갑니다. 줄은 썸네일 · 이름 · 여는 쪽, 종류, 상태(공개 · 링크 전용, 숨겼으면 숨김), 활동 개수(모집 중 · 예정 · 지난), 지우기. 조건을 보내므로 ADMIN 토큰이어야 합니다(아니면 403).
- 상세: 여는 쪽(조직이면 상위 조직 경로와 함께 조직 상세로 이어짐, 사용자가 연 프로그램이면 그 사람 이름), 종류 · 공개 범위 · 숨김 표시, 소개 · 태그 · 공식 사이트 · 커버 · 로고 · 브랜드 색 · 활동 개수 · 최근 활동 · 소개 세 칸. 화면 머리에 고치기 · 숨기기(숨김 풀기) · 지우기. 지우면 목록으로 돌아가고, 숨기면 그 자리에 남습니다.
- 만들기 · 고치기: 여는 조직(필수, 확인된 조직을 서버 이름 검색 `q`로 찾는다. 후보 줄과 고른 뒤의 버튼은 "서울대학교 › 공과대학"처럼 상위 이름을 붙여 보이고 기업집단이면 "그룹" 배지가 붙는다. 고칠 때의 처음 값은 프로그램 응답의 조직이라 기업집단 여부가 없어 배지가 없고, 다시 고르면 붙는다) · 이름 · 종류(프로그램 · 이벤트 두 묶음) · 소개(한 줄 200자) · 공개 범위(공개 · 링크 전용) · 태그(태그 사전에서 10개까지, 붙인 순서) · 커버 · 로고 · 브랜드 색 · 공식 사이트(`https://`) · 소개 세 칸(이런 분께 추천해요 · 미리 알면 좋아요 · 얻어 가는 것: 한 줄에 하나, 10줄 · 줄마다 100자, 빈 줄은 버린다). 만들면 그 상세로 갑니다.
  - 고치기는 전체 바꾸기라 늘 모든 칸을 보냅니다. 사용자가 연 프로그램은 조직 프로그램으로 바꿀 수 없어(서버 400) 여는 쪽을 읽기 전용으로 보이고 `organizationId: null`을 그대로 보냅니다. 어드민에서 만드는 프로그램은 늘 조직 프로그램입니다(조직 없이 만들면 운영자 본인이 연 사용자 프로그램이 된다).
  - 커버(5MB) · 로고(2MB): png · jpeg · webp를 고르면 브라우저가 픽셀 크기를 재고(`createImageBitmap`, 서버는 이미지를 열지 않는다. 가로 · 세로 20000px까지) 저장할 때 `POST /v1/uploads` → 저장소 `PUT` → `{uploadId, width, height}`로 보냅니다. 그대로 두면 받은 `{url, width, height}`를 다시 보내고, 지우면 `null`입니다(저장 전에는 "되돌리기"로 돌린다). 크기를 재는 동안 다른 파일을 고르면 늦게 끝난 결과는 버립니다. 다른 칸 오류로 저장이 실패해도 같은 파일은 다시 올리지 않습니다.
  - 태그 사전을 만들고 고치는 화면은 아직 없습니다(태그는 서버 API로 넣는다).
- 숨기기 · 숨김 풀기: 확인 대화상자로 묻고 `PUT` · `DELETE /v1/programs/{id}/hidden`. 숨기면 발견 · 홈 · 공개 조회에서 빠집니다.
- 지우기: 확인 대화상자(빨강 채움). 활동이 있으면 409 `HAS_ACTIVITIES` "활동이 있어 지울 수 없어요…"입니다.
- 안내: 409 `PROGRAM_NAME_TAKEN` "같은 이름의 프로그램이 있어요", `STORAGE_DISABLED` "지금은 이미지를 올릴 수 없어요", 업로드 실패(`UPLOAD_*`) · 502. 그 밖의 400은 서버 안내를 그대로 보입니다.
- 썸네일(`entities/program`의 `ProgramLogo`): 프로그램 로고가 있으면 그것, 없으면 여는 조직의 `OrganizationLogo`(로고 → 도메인 로고 → 종류 아이콘 → 첫 글자, 위 "조직 관리")에 맡깁니다. 사용자가 연 프로그램은 연 사람의 사진 → 첫 글자입니다. 순서는 `OrganizationLogo` 한 곳에만 둡니다.

## 활동 목록

`/activities`(메뉴 "활동"): 모든 프로그램의 활동입니다(`views/activities`).

- `GET /v1/activities`의 운영자용 조건(`includeHiddenPrograms` · `includeLinkOnlyPrograms` · `includeClosed`, 서버 활동 API "운영자용 조건")으로 숨긴 · 링크 전용 프로그램의 활동과 오래전에 닫힌 활동까지 50개씩 보입니다. 순서는 서버 묶음 순서(모집 중 → 모집 예정 → 지난 활동)입니다. 조건을 보내므로 ADMIN 토큰이어야 합니다.
- 이름 찾기(서버 `q`, 치는 동안 0.25초 기다린다), 모집 상태(전체 · 모집 중 · 모집 예정 · 모집 끝), 여는 쪽(전체 · 조직 · 사용자), 프로그램 거르기(펼치면 이름 순 20개, 이름으로 찾는다, 맨 위 "모든 프로그램"이 풀기). 프로그램을 고르면 서버가 여는 쪽을 보지 않아 여는 쪽 거르기를 숨기고 풉니다. 바꾸면 첫 쪽으로 갑니다. 고른 프로그램이 그새 지워지면 다시 시도 대신 "프로그램 거르기 풀기"를 보입니다.
- 줄: 프로그램 썸네일 · 이름과 프로그램 이름(활동 이름이 프로그램끼리 겹치기 쉬워 버튼 · 확인 창에도 프로그램 이름을 붙인다)(누르면 `/programs/{프로그램}/activities/{활동}` 편집 화면, 메뉴는 "프로그램"이 켜진다) · 모집 기간 · 모집 상태(닫은 활동은 "닫음") · 참여 방식 · 정원(바깥 신청은 "없음", 앱 참여에 정원이 없으면 "제한 없음") · 닫기(다시 열기) · 지우기.

## 프로그램의 활동

`/programs/{id}`의 "활동" 표, `/programs/{id}/activities/new`(만들기), `/programs/{id}/activities/{activityId}`(고치기). 서버 [활동 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/activity.md)를 씁니다(`entities/activity`, `features/edit-activity` · `features/manage-activity`, `views/activity-editor`).

- 목록: `GET /v1/programs/{id}/activities`를 최근에 만든 순 20개씩. 칸은 이름(누르면 편집 화면) · 모집 기간 · 모집 상태(모집 중은 민트, 닫은 활동은 "닫음") · 참여 방식 · 닫기(다시 열기) · 지우기. 위에 "활동 만들기".
- 편집기는 시트가 아니라 전체 화면입니다(일정 50개 · 구분 5묶음 · 항목마다 덮어쓰기가 480 시트에 들어가지 않는다). 아래에 붙은 저장 줄에 저장을 막는 까닭과 서버 오류를 보입니다.
  - 기본값: 이름 · 모집 기간 · 활동 기간(시작 · 끝마다 날짜와 시각, 한쪽만 알면 한쪽만, 시각은 "시각 지우기"로 모름) · 장소 다섯 칸 · 신청 링크 · 공식 안내 · 필수 자격 · 우대 자격(한 줄에 하나) · 참여비 · 혜택. 날짜는 연도가 보이게 브라우저 날짜 칸을 쓰고 시각은 디자인 시스템 `TimePicker`입니다(디자인 시스템 `DatePicker`는 연도를 보이지 않는다).
  - 참여 방식: 바깥 신청 링크 · 앱에서 바로 참여 · 앱에서 신청 · 승인. 앱 참여일 때만 정원 · 최소 인원을 받고, 바깥 신청이면 보내지 않습니다(서버 400).
  - 일정(시안 "어드민 일정 편집기"의 목록 판): 선발 과정 · 활동 일정을 더하고 줄마다 묶음 · 제목 · 날짜(또는 "날짜 미정"과 글자 날짜) · 끝 · 위로 · 아래로 · 빼기. 선발 과정에는 결과 묻기 상태(통과 · 탈락 하나씩, 그 밖 여러 개, 10개까지)를 답니다. 서버 순서는 보낸 순서라 화면도 다시 줄 세우지 않습니다. 시안의 캘린더 편집기(FullCalendar)와 ICS 가져오기는 이번 범위가 아닙니다.
  - 보기 전환(시안 "일정 편집기 위에 기본 · 서울 · 대전 … 보기 전환"): 구분이 있으면 일정 위에 "기본"과 항목마다의 보기가 생깁니다. 항목 보기에서는 그 항목의 일정을 고치고(기본 일정에 더해진다), 아래에 그 항목을 고르면 보일 일정을 앱처럼 선발 과정 · 활동 일정으로 묶어 미리 보입니다(서버 "해석 규칙"을 항목 하나로). 서버 #248(일정그룹)이 대신하는 일정(`replaces`)을 없애 고르는 칸도 없앴습니다. #248 전 서버에서 받은 대신하기는 그대로 되돌려 보내고(지우지 않게), 그것이 대신하는 기본 일정을 빼면 그 일정이 항목 일정 끝의 더하는 일정이 된다고 먼저 묻습니다.
  - 선발 단계(서버 "선발 단계", 계약 "트랙마다 다른 선발 과정"): 일정 위에 단계의 순서 · 이름(5단계까지)을 적습니다. 적으면 선발 과정 일정마다 단계와 역할(진행 · 발표)을 고르는 칸이 생기고, 고르지 않은 일정이 있거나 같은 단계의 같은 역할이 한 사람에게 둘 이상 맞으면(같은 일정그룹이거나, 함께 맞는 사람이 있을 수 있는 두 그룹: 서울과 서울 + AI는 겹치고 서울 + AI와 대전 + 디자인은 겹치지 않는다) 저장 전에 막습니다(서버 400 `schedules.stage`와 같은 규칙).
  - 일정그룹(서버 "일정그룹"): 일정 절의 "일정그룹"으로 항목을 여럿 붙인 그룹을 만들고, 보기 전환에 "일정그룹 · 서울 + AI"처럼 생깁니다. 그 보기에서 구분마다 항목을 여러 개 고르고(다른 구분끼리 그리고, 같은 구분끼리 또는) 그룹의 일정을 고칩니다. 골라 담기 구분은 붙일 수 없고, 선발 과정 일정이 든 그룹에는 지원할 때 고르는 구분만 붙입니다. 서버가 저장된 항목의 id만 받으므로 저장하지 않은 항목은 "(저장 뒤)"로 막고 먼저 저장하라고 알립니다. 항목이 둘 미만이거나 지운 항목만 남은 그룹도 저장 전에 막습니다(하나면 그 항목의 일정에 넣는다).
  - 서버 400은 저장 줄과 함께 `detail`의 칸 이름으로 고른 절(단계 · 일정 · 구분) 안에도 보입니다.
  - 구분(시안 ③-f~h): 묶음마다 이름 · 종류(트랙 · 분야 · 직군 · 지역 · 그 밖) · 아이콘 · 방식(골라 담기 · 지원할 때 고름 · 호스트가 배정, 새 묶음은 지원할 때 고름), 항목마다 이름과 "이 항목만 다르게". 펼쳐 장소 · 필수 자격 · 우대 자격 · 참여비 · 혜택 · 활동 기간을 켜면 기본값이 채워진 칸이 나오고 고칠 곳만 바꿉니다. 켜도 비우면 서버는 덮어쓰지 않는 것으로 저장합니다("없음으로 덮어쓰기"는 서버에 없다). 묶음 순서가 해석 순서입니다.
  - 충돌 경고: 서로 다른 묶음의 항목이 같은 칸을 덮어쓰거나 같은 기본 일정을 대신하면 저장 전에 "참여비: 캠퍼스(대전) · 트랙(피지컬 AI). 함께 고르면 뒤 묶음의 값이 보여요: 트랙"처럼(사용자가 지은 이름 뒤에는 받침을 몰라 조사를 붙이지 않는다) 알립니다. 저장은 막지 않습니다(서버 `trackConflicts`와 같은 규칙으로 화면이 센다).
- 저장 전 검사: 이름, 끝이 시작보다 앞선 기간 · 일정(같은 날이면 두 시각이 있을 때만 견준다), 끝이 있는 일정의 두 시각 짝, 일정 제목 · 날짜, 선발 과정 일정의 상태 이름, 묶음 · 항목 이름(비거나 겹침, 서버처럼 대소문자 무시), 좌표(범위 포함), 정원 1~10000 · 최소 인원 1 이상 정원 이하를 화면이 먼저 막습니다(서버 400과 같은 규칙). 저장하는 동안은 폼을 잠그고, 끝나면 누른 칸으로 초점을 돌려줍니다. 이 화면이 모르는 참여 방식은 고르지 않은 채로 두고 받은 값 그대로 저장합니다. 고치기는 경로가 아니라 그 활동의 프로그램으로 보냅니다.
- 저장 본문: 고치기는 전체 바꾸기라 늘 모든 칸을 보내고, 일정 · 선택지 · 묶음 · 항목 · 항목 일정의 id를 그대로 실어 그 행을 남깁니다(빼면 새 행이 되고, 결과를 기록한 사람이 있으면 409 `SCHEDULE_IN_USE`). 항목 일정의 `replaces`는 받은 값을 본문 자리로 다시 세어 보냅니다(#248 뒤 서버는 늘 null을 주므로 늘 null). 여러 항목을 붙인 일정그룹(`scheduleGroups`), 선발 단계(`selectionStages`), 구분의 방식(`mode`), 일정의 `stage`도 늘 보냅니다(빼면 서버가 지우고 `mode`는 `APPLY`가 된다). 일정의 단계는 초안에서 단계의 key로 들고 보낼 때 자리(`index`)로 바꾸므로 단계를 옮기거나 빼도 따라갑니다. 응답 전용인 `stage.id`는 보내지 않습니다. #248 전 서버는 이 칸을 싣지 않아 빈 것으로 읽고, 보내도 모르는 칸이라 읽지 않습니다. 저장하면 응답으로 폼을 다시 만들어 새 행도 id를 받습니다. 만들면 그 활동의 편집 화면으로 갑니다.
- 닫기 · 다시 열기: 확인 대화상자로 묻고 `PUT` · `DELETE /v1/activities/{id}/closed`. 닫으면 모집 기간과 관계없이 모집 끝입니다.
- 지우기: 확인 대화상자(빨강 채움). 담은 사람이 있으면 409 `HAS_PARTICIPATIONS` "담은 사람이 있어 지울 수 없어요. 모집을 닫아 주세요"입니다. 편집 화면에서 지우면 프로그램 상세로 돌아갑니다.
- 안내: 409 `ACTIVITY_NAME_TAKEN` · `SCHEDULE_IN_USE` · `STATUS_OPTION_IN_USE` · `STAGE_IN_USE`(결과를 정한 지원자가 있는 선발 단계 빼기) · `HAS_APPLICATIONS`는 풀어 쓰고, 그 밖의 400은 서버 안내(칸 이름이 실린다)를 그대로 보입니다.
- 저장하지 않고 화면을 떠나도 묻지 않습니다.

## 관련 활동 · 연락처 공유

활동 편집 화면(고치기만) 폼 아래의 "관련 활동" · "참가자 목록에서 연락처 공유" 절. 서버 [활동 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/activity.md) "관련 활동"(#260)과 [참가자 목록에서 공유 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/contact-share.md) "호스트의 켜기"(#261)를 씁니다(`entities/activity`의 `api/related.ts`, `features/edit-related-activity` · `features/toggle-contact-share`). 계약은 product/02-states-policies.md "관련 활동" · "참가자 목록에서 공유"입니다.

- 둘 다 활동 본문과 따로 된 주소라 고르거나 스위치를 바꾸면 바로 저장되고, 활동 저장 본문에는 싣지 않습니다(활동 응답의 `related`도 읽지 않고 `GET …/related`로 받는다).
- 관련 활동: 지금 값(`GET …/related`, 없으면 204)을 종류(활동(회차) · 시리즈) · 이름 · 시리즈의 지금 회차와 같은 호스트인지(다르면 "회원이 연 활동"으로 보인다는 안내)로 보입니다. "고르기 · 바꾸기"는 활동(회차) | 시리즈를 고르고 서버 이름 검색(활동은 운영자용 전체 목록 `q`, 시리즈는 운영자용 프로그램 목록 `q`, 20개, 입력을 0.25초 멈추면)으로 찾아 누르면 `PUT …/related {activityId | programId}`입니다. 이 활동과 이 활동의 시리즈는 막습니다(서버 400). "지우기"는 확인 대화상자로 묻고 `DELETE …/related`입니다. 신청 자격은 서버가 `NONE`만 받아 고르는 칸이 없습니다.
- 연락처 공유: 스위치(`PUT …/contact-share {enabled}`, 기본 꺼짐)와 목록이 닫히는 날(`closesOn`, 끝을 모르면 닫지 않음)을 보입니다.

## 참가자 · 선발 결과

`/programs/{id}/activities/{activityId}/participants`(활동 편집 화면 머리의 "참가자", 앱 참여 활동만)와 지원자 한 사람 `…/participants/{userId}`. 서버 [참가 기록 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/participation.md) "앱 참여 신청" · "호스트가 구분 정하기" · "지원서 질문과 답변" · "선발 결과 발표"를 씁니다(`entities/participant`, `features/decide-selection` · `assign-tracks`, `views/participants` · `participant-detail`). 계약은 product/02-states-policies.md "참여 조건과 선발"입니다.

- 목록: 신청 순으로 모두(서버가 쪽 없이 준다). 칸은 이름(상세 링크) · 상태(대기 · 확정 · 거절) · 지금 단계 · 표시(발표 전) · 탈락 단계(단계 발표로 끝났을 때, 바로 거절이면 "바로 거절") · 트랙 · 신청 시각. 단계를 적지 않은 활동의 단계는 이름이 없어 "선발"로 보입니다.
- 결과를 알리는 방식(`GET` · `PUT …/selection`): 바로 알림 · 한꺼번에 발표. 고르면 바로 저장합니다.
- 단계 보기: 선발 단계를 적은 활동은 "전체 · 1 서류 · 2 면접"으로 고르고, 단계를 고르면 그 단계에 있는 대기 중인 지원자만 보이며 체크 칸으로 여럿(맨 위 줄은 모두)을 고릅니다. 단계를 적지 않은 활동은 단계가 하나라 늘 고를 수 있습니다.
- 표시(`PUT …/selection-marks`): 한꺼번에 발표면 "통과로 표시 · 탈락으로 표시 · 표시 지우기"를 바로 보냅니다(지원자에게 보이지 않는다). 바로 알림이면 표시가 곧 발표라 "통과 발표 · 탈락 발표"가 먼저 확인 대화상자로 바뀔 수를 보입니다.
- 발표(`POST …/selection-announcements`, 한꺼번에 발표만): 골라 담기가 아닌 구분마다 대상 트랙을 하나 고를 수 있고(비우면 모두), 아래에 "발표하면: 다음 단계로 n명 · 확정 n명 · 탈락 n명 · 표시하지 않은 n명은 남아요"를 늘 보입니다. "발표하기"는 같은 수와 대상을 확인 대화상자로 묻습니다. 수는 서버 발표 미리 보기(`GET …/selection-announcement-preview?stageId=&trackIds=`, #259, 발표와 같은 함수)의 `advanced` · `confirmed` · `rejected`와 정원 판정(`overCapacity` · `capacity`, 지금 확정 수는 `approvedAfter - confirmed`)을 쓰고, "표시하지 않은 n명"만 화면이 셉니다. 미리 보기는 신청자 쿼리 아래라 표시 · 발표 뒤 함께 다시 받고, 대화상자를 열 때도 다시 받습니다. 받기 전이거나 그 주소가 없는 옛 서버(404) · 실패면 화면이 서버 `decisionStages`와 같은 규칙으로 센 값으로 되돌아갑니다(`features/decide-selection/lib/stages.ts`: 마지막 단계인지는 신청자의 `selection.lastStage`를 먼저 믿고, 없으면 그 사람에게 맞는 일정에 없고 다른 일정에는 있는 단계를 건너뛰어 셈). 바로 알림의 확인(고른 사람만)은 서버 미리 보기가 고른 사람을 받지 않아 늘 화면이 셉니다. 확정이 정원(승인된 수 + 이번 확정)을 넘으면 대화상자에 먼저 알리고, 서버 409 `FULL`은 풀어 씁니다. 실제 수는 서버 응답을 토스트로 보입니다.
- 409 `NOT_AT_STAGE`(그사이 다른 운영자가 발표함)와 400 · 404면 목록을 다시 받습니다.
- 지원자 상세: 핸들 · 상태 · 지금 단계 · 표시 · 탈락 단계 · 신청 · 결정 시각, 지원서 답(질문 순서, 고른 것은 배지, 링크는 새 탭), 트랙.
- 트랙 배정(`PUT …/participants/{userId}/tracks`): 구분마다 지금 항목을 보이고, 방식이 호스트가 배정(`ASSIGN`)인 구분만 고릅니다("배정 안 함"으로 비운다). 서버가 통째로 바꾸기라 받은 `trackIds`에서 배정 구분의 항목만 바꾸고 나머지(지원할 때 고른 항목)는 받은 그대로 보냅니다.
- 수료(서버 "수료", #256): 목록의 "수료" 칸에서 확정된 사람마다 "수료 표시 · 수료 지우기"(`PUT` · `DELETE …/participants/{userId}/completion`)와 표시한 시각을 보입니다. 화면 머리의 "확정 전원 수료"(`POST …/completions`, `userIds` 없이)는 확정된 사람 가운데 아직 수료가 아닌 수를 먼저 묻습니다. 409 `NOT_CONFIRMED` · `PROGRAM_NOT_STARTED` · `NOT_PROGRAM`(이벤트)은 풀어 쓰고, 지원자 상세에는 수료 시각 줄이 있습니다. 수료는 알림을 보내지 않습니다.
- 승인 · 거절 바로 결정(`PUT …/approval`)과 안내 보내기 · 호스트 메모는 이번 범위가 아닙니다.

## 지원서 질문

활동 편집 화면 아래의 "지원서 질문" 절(저장된 참여 방식이 앱 참여일 때만). 서버 `GET` · `PUT /v1/activities/{id}/questions`를 씁니다(`entities/application-form`, `features/edit-questions`). 활동 저장과 따로 "질문 저장하기"로 저장합니다.

- 질문마다 제목(한 줄 200자) · 설명(1000자) · 종류(짧은 글 · 긴 글 · 하나 고르기 · 여러 개 고르기 · 링크) · 필수 · 선택지(고르는 질문만, 한 줄에 하나 2~20개, 100자, 대소문자 무시 겹침 없음) · 위로 · 아래로 · 빼기. 30개까지. 저장 전에 서버 400과 같은 규칙으로 막습니다.
- 보이는 순서가 지원서의 순서입니다. 받은 질문은 `id`를 실어 고친 것으로 보내고 빼면 서버가 지웁니다.
- `locked`(신청이 하나라도 있음)면 받은 질문은 요약으로만 보이고 "고칠 수 없음"이며 빼기가 막힙니다. 순서 바꾸기와 새 질문만 되고, 잠긴 질문은 받은 값 그대로 보냅니다. 409 `QUESTIONS_LOCKED`는 풀어 쓰고 질문을 다시 받습니다.
- 디자인 시스템 `FormQuestionEditor`는 종류가 서버와 다르고(예/아니오 · 프로젝트) 설명 · 선택지 칸이 없어 쓰지 않았습니다.

## 챕터 · 과제

`/programs/{id}/activities/{activityId}/assignments`(활동 편집 화면 머리의 "챕터 · 과제", 이벤트 프로그램에는 없다)와 과제 하나의 제출 현황 `…/assignments/{assignmentId}`. 서버 [챕터와 과제 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/assignment.md)(#257, V62)를 씁니다(`entities/assignment`, `features/edit-chapters` · `edit-assignment`, `views/assignments` · `assignment-submissions`). 계약은 product/02-states-policies.md "챕터와 과제", DECISIONS D-50~D-53(50개까지, 팀 과제 없음, 채점 없음, 낸 것은 호스트만)입니다.

- 챕터 절: 챕터마다 이름(한 줄 50자) · 위로 · 아래로 · 빼기 · "일정 고르기"(펼치면 활동의 저장된 일정 모두: 기본 일정 · 구분 항목의 일정 · 일정그룹의 일정, 반복 일정은 회차가 아니라 일정 하나). 일정은 챕터 하나에만 속해 다른 챕터의 일정을 고르면 옮겨 오고, 그 줄에 "지금 OO에 있어요. 고르면 옮겨요"를 미리 보입니다. "챕터 저장하기"가 `PUT …/chapters`로 통째로 보냅니다(받은 챕터는 `id`, 새 챕터는 `id` 없이, 뺀 챕터는 서버가 지우고 그 일정 · 과제는 챕터 없이 남는다고 저장 줄에 알린다). 기간은 서버가 계산한 `period`를 보이고, 고친 챕터는 "저장하면 다시 계산돼요", 새 챕터는 "저장하면 계산돼요"입니다. 새 챕터의 이름은 "n주차"로 채워 둡니다. 과제 쓰기 뒤 챕터를 다시 받아도(기간 · 과제 수) 저장하지 않은 챕터 고침은 남습니다.
- 과제 목록(`GET …/assignments`, 운영자는 호스트라 `counts`가 온다): 챕터 순서로 묶고 챕터 없는 과제는 맨 뒤 "챕터 없음"(챕터가 없으면 "모든 과제"), 묶음 안은 서버 순서(마감 순). 줄은 제목(누르면 제출 현황) · 대상 · 열리는 때, 마감(시각을 모르면 서버가 보는 "(23:59)"), 늦은 제출 받음, "대상 n명 · 낸 n명 · 늦게 낸 n명", 고치기 · 지우기. 묶음마다 "과제" 버튼이 그 챕터를 고른 만들기 시트를 엽니다. 바깥 신청 링크 활동은 과제 절 대신 안내만 보입니다(서버 409 `NOT_APP_JOIN`, 챕터는 둔다).
- 과제 시트(만들기 · 고치기, 통째로 바꾸기라 늘 모든 칸을 보낸다): 제목(100자) · 설명(5000자) · 제출 방법(500자) · 마감(필수, 날짜와 시각) · 열리는 때(선택) · 늦은 제출 받기 · 챕터(저장된 챕터만) · 대상 트랙(지원할 때 고름 · 호스트가 배정 구분만 구분마다 여럿, 골라 담기 구분은 서버가 400이라 두지 않는다, 비우면 모두). 마감이 열리는 때보다 앞서거나 제목 · 마감이 비면 저장 전에 그 칸 아래에서 막습니다.
- 알림: 만들기는 늘, 고치기는 마감(날짜 · 시각 칸)이 받은 값과 다를 때 서버가 대상 참가자에게 `ASSIGNMENT_POSTED`(`CREATED` · `DUE_CHANGED`)를 보냅니다. 그래서 저장 버튼 위에 "만들면 … 알림이 바로 가요" · "마감을 바꿨어요. 저장하면 대상 참가자 n명에게 … 알림이 가고, 마감 하루 전 알림도 다시 가요"를 보이고 버튼 글도 "만들고 알리기" · "저장하고 알리기"로 바뀝니다. 마감을 바꾸지 않은 고치기는 "저장하기"입니다.
- 오류: 400은 detail 끝의 칸 이름(`title` · `description` · `howToSubmit` · `opensAt` · `dueAt` · `chapterId` · `trackIds` · `assignments`, 챕터는 `chapters` · `chapters.name` · `chapters.scheduleIds` · `chapters[n].id`)을 풀어 그 칸 아래와 저장 줄에 보입니다. 챕터 400은 서버가 어느 챕터인지 알리지 않아 절 아래에만 보입니다. 409 `NOT_PROGRAM` · `NOT_APP_JOIN`과 404 `ASSIGNMENT_NOT_FOUND`는 풀어 쓰고, 없는 챕터 · 일정 · 과제면 목록(과 활동)을 다시 받습니다.
- 지우기: 확인 대화상자(빨강 채움)가 "참가자가 낸 것 n개도 함께 지워져요"를 함께 묻습니다.
- 제출 현황(`GET /v1/assignments/{id}/submissions`): 과제 한 건 API가 없어 과제 목록에서 찾아 요약(마감 · 열리는 때 · 챕터 · 대상 트랙 · 수 · 제출 방법 · 설명)을 보이고, 상태(전체 · 안 냄 · 냄 · 늦게 냄 · 놓침, 수와 함께)로 거릅니다. 줄은 이름(지원자 상세 링크) · 핸들 · 트랙, 상태, 낸 시각(서울), 낸 링크(https만 새 탭 링크, 그 밖은 글자로) · 메모. 머리에 고치기 · 지우기(지우면 과제 화면으로).
- 서버에 없어 두지 않은 것: 챕터 복제, "주마다 챕터 만들기"(반복 규칙과 함께 만드는 화면), 과제 한 건 조회. 점수 · 의견은 계약상 없습니다.

## 시간표

`/programs/{id}/activities/{activityId}/timetable`(활동 편집 화면 머리의 "시간표 편집", 만들기 화면에는 없다). 서버 [시간표 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/timetable.md)의 `GET` · `PUT /v1/activities/{id}/timetable`을 씁니다(`entities/timetable`, `features/edit-timetable`, `views/timetable-editor`). 계약은 product/02-states-policies.md "일정과 시간표"입니다.

- 화면은 활동 편집기와 같은 전체 화면 틀(묶음 카드 · 아래에 붙은 저장 줄)입니다. 활동(일정 · 트랙)과 시간표를 함께 받은 뒤 그립니다. 조회는 공개 API지만 토큰을 붙여 불러 접속 링크가 모두 실립니다.
- 기본 보기: 목록 · 격자(`view`). 트랙이 없으면 방문자 화면은 격자 대신 목록이라고 알립니다.
- 섹션: 활동 전체(활동 기간, `scheduleId` 없음)가 먼저, 이어서 항목이 있는 일정(받은 시간표의 순서), 그다음은 "다른 일정에 시간표 넣기"로 고른 일정입니다. 일정은 기본 일정 · 구분 항목의 일정 · 일정그룹의 일정 모두이고(저장된 일정만), 섹션 머리에 그 전체 시간(반복 일정이면 첫 회차, 글자 날짜면 그 글자)을 보입니다.
- 항목 한 줄: 종류(항목 · 쉬는 시간) · 제목 · 시작 · 끝("1일째 · 11월 16일 (월)"과 `TimePicker`, 서버의 `{day, time}`: 전체 시간의 시작 날짜가 0일째) · 위로 · 아래로 · 복제 · 빼기, 대상 트랙(구분마다 여럿, 비우면 공통 항목), "자세히"(소개 · 장소 이름 · 주소 · 좌표 · 온라인과 접속 링크 · 태그 · 표시 이름 · 추천 대상 · 원문 링크 · 발표자 · 파트 · 딸린 곳). 접은 줄에는 채운 칸을 요약합니다. 골라 담기 구분의 트랙을 고른 일반 항목에는 "골라 담기" 배지(서버 `pickable`과 같은 규칙)가 붙습니다. 쉬는 시간은 제목과 시각만 보냅니다(다른 칸은 초안에 남아 항목으로 되돌리면 다시 간다).
- 여러 항목 넣기: 섹션의 "항목" · "쉬는 시간"(또는 아래의 "아래에 … 추가")은 그 섹션 마지막 항목이 끝나는 때에 시작하는 한 시간짜리 줄을 끝에 더하고 그 줄로 초점을 옮깁니다. 복제는 id 없이 바로 아래에 둡니다(담은 기록은 옮겨 가지 않는다). 서버는 섹션 안을 시작 순으로 늘어놓고 시작이 같으면 보낸 순서라, 위아래 옮기기는 같은 시각의 순서를 정합니다. 저장하면 응답으로 다시 만들어 시작 순이 됩니다.
- 태그: 쉼표로 나눠 5개까지(하나 20자), 시간표에 이미 쓴 태그는 눌러 붙입니다(서버에 활동의 태그 목록이 없다).
- 저장 전 검사(서버 400과 같은 규칙, 저장을 막고 그 항목 아래에 보인다): 제목, 시각, 끝이 시작보다 뒤, 같은 섹션에서 대상(`trackIds`, 순서 무시)이 똑같은 항목끼리의 겹침(쉬는 시간은 대상이 없다), 전체 시간의 시작과 끝을 모두 알 때 그 밖, https 링크, 태그 · 글자 수, 발표자 이름 · 파트 제목, 좌표 짝.
- 저장 본문: 전체 바꾸기라 섹션 순서대로 모든 항목을 보내고, 받은 항목은 `id`를 그대로 실어 그 항목과 담은 기록을 남깁니다. 받은 시간표를 고치지 않고 저장하면 받은 `sections[].items`에 섹션의 `scheduleId`를 붙인 것과 같은 본문입니다(응답 전용 `pickable` · `online` · `startAt` · `picked`, 장소의 `short` · `regionCode`는 보내지 않는다). 받은 항목을 빼면 저장 줄에 "뺀 항목 n개가 지워지고, 그 항목을 담은 기록도 함께 지워져요"를 보입니다(막지는 않는다).
- 서버 400은 저장 줄과 함께, `detail`에 `items[n]`이 있으면 보낸 본문의 n번째 항목 아래에, 없으면 "기본 보기" 절 안에 보입니다.
- 저장하지 않고 화면을 떠나도 묻지 않습니다.

## 배포 전에 할 일

설정은 사용자가 합니다. 아래가 빠지면 어드민 주소에서 로그인이 실패합니다(`<어드민>`은 예: `https://admin.dearby.wid.io.kr`, 끝 `/` 없이).

| 할 곳 | 할 일 |
| --- | --- |
| Vercel | 이 저장소로 프로젝트를 만들고 도메인을 붙인다. 환경 변수 `API_ORIGIN`(서버 주소, 빌드할 때 필요) · `ADMIN_ORIGIN`(`<어드민>`, 없으면 로그인이 모두 막힌다) · `NEXT_PUBLIC_GOOGLE_CLIENT_ID` · `NEXT_PUBLIC_APPLE_SERVICES_ID` · `NEXT_PUBLIC_DISCORD_CLIENT_ID` · `NEXT_PUBLIC_BRANDFETCH_CLIENT_ID`(웹과 같은 값). 지역은 `vercel.json`이 서울(`icn1`)로 정한다 |
| 구글 | Google Cloud 콘솔 › 사용자 인증 정보 › 웹과 같은 OAuth 클라이언트 › 승인된 JavaScript 원본에 `<어드민>`(로컬은 `http://localhost:3001`). 서버 `GOOGLE_CLIENT_IDS`는 같은 클라이언트라 그대로 |
| 애플 | Apple Developer › Services ID(웹과 같은 것) › Sign in with Apple › Domains에 어드민 도메인, Return URLs에 `<어드민>/`(끝 `/` 포함, https만). 서버 `APPLE_REDIRECT_URIS`에도 같은 `<어드민>/`를 쉼표로 더한다(없으면 애플 로그인이 400) |
| 디스코드 | 개발자 포털 › 웹과 같은 앱 › OAuth2 › Redirects에 `<어드민>/auth/discord/callback`(로컬은 `http://localhost:3001/auth/discord/callback`). 서버 `DISCORD_REDIRECT_URIS`에도 글자 그대로 더한다(없으면 400) |
| 서버 DB | 운영자 계정에 `ADMIN` 역할을 넣는다(위 "운영자 판정"). 넣은 뒤 어드민을 새로 고친다 |
| GitHub Actions | 이 저장소 전용 자체 호스트 러너를 `dearby-admin` 라벨로 등록한다(웹 러너와 같은 방식). 없으면 CI가 대기한다 |

- 서버에는 CORS 허용 주소가 따로 없습니다. 브라우저는 어드민 주소의 `/v1`(rewrites)만 부릅니다.
- 미리 보기 배포 주소는 `ADMIN_ORIGIN` · 제공자 등록과 달라 로그인할 수 없습니다.

## 신고 · 문의

서버 [신고 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/report.md) · [문의 API](https://github.com/fixabley/dearby-server/blob/main/docs/api/inquiry.md)의 목록과 처리 표시(ADMIN만)를 씁니다.

- `/reports`: 신고 대상 종류(`entities/report`의 `REPORT_DOMAINS`, 지금은 프로필 하나라 종류가 둘 이상일 때만 탭이 보인다) · 처리 상태(처리 전 · 처리함 · 기각 · 전체, 처음은 처리 전)로 거르고 최신순 50건씩 봅니다. 줄에는 대상(신고 시점의 이름, `NEXT_PUBLIC_WEB_ORIGIN`이 있으면 웹 프로필로 가는 새 탭 링크), 사유, 내용, 신고 시각이 있습니다. 대상이 이름을 바꿨거나 다른 사람이 그 이름을 쓸 수 있어 링크는 참고용입니다.
- `/inquiries`: 처리 상태로 거르고 최신순 50건씩 봅니다. 줄에는 이메일, 로그인 사용자 표시, 내용, 받은 시각이 있고 `답장`은 `mailto:`로 메일 앱을 엽니다(제목 · 본문은 채우지 않는다).
- 처리 표시(`features/mark-review`): `처리함` · `기각` 버튼. 처리 전으로는 되돌리지 못하고 처리함과 기각 사이는 고칠 수 있어, 현재 상태 버튼만 막습니다. 서버는 기록만 하며 메일을 보내거나 대상을 숨기지 않습니다.
- 대상에 대한 조치(숨기기 · 이용 정지)는 서버에 API가 없어 두지 않았습니다.
- 신고 내용 · 이메일은 화면에만 그립니다(주소 · 로그에 넣지 않는다).

## 로컬 확인

서버는 [dearby-server](https://github.com/fixabley/dearby-server) README "로컬 실행"대로 띄우되, 다른 세션과 겹치지 않게 compose 프로젝트 이름(`-p`)과 포트(`TEST_DB_PORT` · `DB_PORT` · `SERVER_PORT`)를 따로 잡습니다. 어드민은 `API_ORIGIN=<서버> ADMIN_ORIGIN=http://localhost:<포트> npx next dev -p <포트>`로 환경 변수만 넘깁니다.

로컬에는 로그인 제공자 설정이 없어 버튼이 모두 숨으므로(웹 README의 로컬 방법과 같이) 로그인은 쿠키로 합니다.

1. 로컬 DB에 사용자(`users`), 역할(`user_roles`: 운영자는 `USER` · `ADMIN`, 일반 사용자는 `USER`), refresh token 행(`refresh_tokens`: `token_hash`는 무작위 값의 SHA-256 hex, `expires_at`, `created_at`)을 넣습니다.
2. 임시 프로필의 헤드리스 Chrome에 그 원래 값을 쿠키 `dearby_admin_refresh`(domain `localhost`, path `/api/auth`, httpOnly)로 넣고 어드민을 엽니다. refresh token은 쓸 때마다 바뀌니 실행마다 새 행을 넣습니다.
3. 운영자와 일반 사용자 둘 다 봅니다. 일반 사용자는 "운영자만 들어올 수 있어요"이고 운영자 API(`/v1/organizations?verified=false` 등)를 부르지 않아야 합니다.
4. 끝나면 띄운 것은 포트 → PID → 작업 폴더를 확인해 그 PID만 내리고 compose도 내립니다.
