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
