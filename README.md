# flower-ui

CI/CD 플랫폼 Flower의 웹 화면입니다. 애플리케이션을 등록하고, 빌드와 배포 작업을 만들고, Vault 시크릿 접근 권한을 관리합니다.

React 19, TypeScript, Vite, Tailwind CSS 4를 사용합니다.

## 시작하기

Node.js 22.12 이상이 필요합니다.

```bash
npm ci
npm run dev
```

개발 서버는 `https://localhost:3421`에서 실행됩니다. 자체 서명 인증서를 쓰므로 처음 접속할 때 브라우저 경고가 나타납니다. `/api/flower/v1`과 `/edge` 요청은 `http://localhost:30512`로 전달되므로 백엔드를 먼저 실행해야 합니다.

### mock 모드

백엔드 없이 화면을 확인하려면 mock 모드로 실행합니다.

```bash
npm run dev:mock
```

`http://localhost:3421`로 접속합니다(`https`가 아닙니다). [msw](https://mswjs.io)가 `src/main/apis`의 요청을 가로채 샘플 데이터로 응답하며, 실제 백엔드로는 요청을 보내지 않습니다.

- Flower와 Vault 로그인은 아무 사용자 이름과 비밀번호로나 할 수 있습니다.
- 생성·수정·삭제한 내용은 화면에 반영되지만, 새로고침하면 처음 샘플로 돌아갑니다.
- 빌드는 현황을 조회할 때마다 진행되어 약 30초 뒤 끝납니다. 이미지 태그에 `fail`을 넣으면 실패합니다.
- 배포도 같은 방식으로 진행되어 약 20초 뒤 끝납니다. 이미지 태그에 `crash`가 들어 있는 빌드(샘플의 `1.2.2-crash` 등)를 배포하면 재시작을 되풀이하다 실패합니다.
- 빌드를 만들 때 "빌드가 성공하면 자동으로 배포"를 켜면 빌드가 끝난 뒤 배포까지 이어집니다. mock 데이터는 새로고침하면 초기화되므로, 그때는 예약한 빌드를 찾지 못해 자동 배포가 취소됩니다.
- 샘플 데이터는 `src/main/mocks/mock-store.ts`, 응답은 `src/main/mocks/handlers`에 있습니다.
- API를 추가하면 핸들러도 추가해야 합니다. 핸들러가 없는 API는 501로 응답하고 콘솔에 경로를 출력합니다.

## 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run dev:mock` | 백엔드 없이 샘플 데이터로 개발 서버 실행 |
| `npm run lint` | ESLint 검사 |
| `npm run build` | 타입 검사 후 `dist`에 빌드 |
| `npm run preview` | 빌드 결과 미리보기 |
| `./build.sh` | Docker 이미지를 빌드해 레지스트리에 푸시 |

## 화면

| 경로 | 화면 |
|---|---|
| `/` | 홈: 메뉴와 최근 빌드·배포 현황 |
| `/app` | 애플리케이션과 배포 자원 관리 |
| `/build` | 빌드 작업 생성과 현황 |
| `/deploy` | 배포 작업 생성과 현황 |
| `/secret` | Vault 애플리케이션 관리 |
| `/template` | 웹사이트 의뢰 템플릿 작성 |
| `/auth/signin` | 로그인 |

## 구조

```text
src/
├── app.tsx          라우팅
├── css/index.css    Tailwind 테마와 전역 스타일
├── assets/          로고와 아이콘
└── main/
    ├── apis/        API 요청과 타입
    ├── components/  여러 화면이 함께 쓰는 컴포넌트
    ├── hooks/       공용 훅과 상태 저장소
    ├── mocks/       mock 모드의 샘플 데이터와 응답
    ├── pages/       화면별 코드
    └── utils/       공용 함수
```

`@apis`, `@assets`, `@components`, `@css`, `@hooks`, `@pages`, `@utils` 경로 별칭을 사용할 수 있습니다.

## 운영

`nginx.conf`는 정적 파일만 제공합니다. `/api/flower/v1`과 `/edge`는 앞단의 프록시가 백엔드로 전달해야 합니다.
