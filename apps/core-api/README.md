# core-api

필라테스 플래너의 백엔드 API (NestJS 11 · TypeORM · MySQL). 백오피스(`apps/back-office`)와 고객 웹(`apps/web`)이 함께 쓴다.

## 처음 실행하기

1. MySQL 8을 띄우고 DB를 만든다 (`utf8mb4`).
2. `.env.example`을 복사해 `.env.local`을 만들고 값을 채운다. `JWT_SECRET`은 아무 긴 문자열이면 된다.
3. 스키마를 만들고 데모 데이터를 넣는다.

```bash
pnpm --filter core-api migration:run   # 테이블 생성 (빈 DB에서 한 번에)
pnpm --filter core-api seed            # 데모 계정·강사 프로필·고객
pnpm --filter core-api dev             # http://localhost:3000
```

환경 파일은 `NODE_ENV`에 따라 `.env.${NODE_ENV}`를 읽는다 (기본 `local`). `.env.*`는 git에 올리지 않는다.

## 데모 계정

`pnpm --filter core-api seed`로 들어가는 계정이다. 비밀번호를 따로 적지 않은 계정은 `pilates1234!`.

| 용도 | 이메일 | 비밀번호 | 상태 |
| --- | --- | --- | --- |
| 관리자 (원장) | `admin@pilates.dev` | `admin1234!` | 활성 |
| 관리자 (실장) | `manager@pilates.dev` | `pilates1234!` | 활성 |
| 강사 (공개 프로필) | `sujin@pilates.dev` | `sujin1234!` | 활성 |
| 강사 (공개) | `yuna@pilates.dev` · `seoyun@pilates.dev` · `doyun@pilates.dev` | `pilates1234!` | 활성 |
| 강사 (비공개) | `jimin@pilates.dev` · `garam@pilates.dev` | `pilates1234!` | 활성 |
| 준비 상태 (첫 로그인 전) | `haneul@pilates.dev` | `haneul1234!` | 준비 → 첫 로그인 때 활성 |
| 퇴사 강사 | `minji@pilates.dev` | `minji1234!` | 퇴사 (로그인 거부) |

예시 고객 36명도 함께 들어간다 (이번 주 가입 6명, 휴대폰 번호 미입력 3명). 휴대폰 번호 `010-1234-5678`(김하나)로 검색을 시험할 수 있다.

백오피스 MVP2 데모 데이터도 함께 들어간다.

| 대상 | 내용 |
| --- | --- |
| 회원권 상품 | 그룹 10회/3개월, 그룹 20회/6개월, 개인 10회/3개월, 그룹 체험 1회(판매 중지) |
| 시간표 | 이번 주·다음 주 월~토 (아침 매트·기구 기초·기구 중급·척추 건강 그룹, 격일 개인 수업) |
| 상담 CRM | 단계마다 카드 1장 이상 (신청 단계 24시간 초과 카드, 고객 웹 접수 카드 포함), 메모·단계 이력 |
| 회원·회원권 | 사용 중(조정 이력 있음)·소진·만료 회원권 |

시드는 이미 있는 직원(이메일)·강사 프로필·고객(카카오 ID)을 건너뛰고, MVP2 데이터는 테이블이 비어 있을 때만 넣으므로
여러 번 실행해도 중복되지 않고 기존 데이터를 바꾸지 않는다.

## 마이그레이션

스키마는 `src/databases/migrations`의 마이그레이션으로만 바꾼다. `synchronize`는 꺼 두었다
(컬럼 타입이 바뀌면 컬럼을 지웠다 다시 만들어 데이터를 잃기 때문).

```bash
pnpm --filter core-api migration:generate src/databases/migrations/<이름>  # 엔티티와 DB의 차이로 생성
pnpm --filter core-api migration:run      # 적용
pnpm --filter core-api migration:revert   # 마지막 하나 되돌리기
pnpm --filter core-api migration:show     # 적용 여부 확인
```

CLI와 시드는 실행 중인 dev 서버(`dist`)를 건드리지 않도록 `dist-cli`로 따로 빌드해 실행한다.

### synchronize로 이미 만든 DB를 이어 쓰는 경우

마이그레이션 도입 전에 `synchronize`로 테이블이 만들어진 DB는 기준 마이그레이션(`Init`)을 실행된 것으로만 기록한 뒤
나머지를 적용한다.

```sql
CREATE TABLE IF NOT EXISTS `migrations` (
  `id` int NOT NULL AUTO_INCREMENT, `timestamp` bigint NOT NULL, `name` varchar(255) NOT NULL, PRIMARY KEY (`id`)
) ENGINE=InnoDB;
INSERT INTO `migrations` (`timestamp`, `name`) VALUES (1798505831289, 'Init1798505831289');
```

그다음 `pnpm --filter core-api migration:run`. 적용 전에 `migration:generate`로 만든 차이가 비어 있는지(또는 새 마이그레이션 내용만 나오는지) 확인하면 안전하다.

## 테스트

e2e 테스트는 테스트용 DB에서만 돈다. `.env.local`을 복사해 `.env.test`를 만들고 `MYSQL_DATABASE`를 `_test`로 끝나는 이름으로 바꾼다
(예: `plates_planner_test`). 이름이 `_test`로 끝나지 않으면 테스트가 시작되지 않는다.

```bash
pnpm --filter core-api test:e2e
```

테스트 시작 때 테스트 DB를 새로 만들고, 마이그레이션을 처음부터 적용한 뒤, 테스트 파일마다 데모 데이터를 다시 넣는다.

| 파일 | 다루는 것 |
| --- | --- |
| `test/auth.e2e-spec.ts` | 로그인 성공·실패·퇴사 거부·첫 로그인 활성화, 비밀번호 해시, 1일 후 만료(시간 조작) |
| `test/staff.e2e-spec.ts` | 직원 검색·필터·정렬, 생성(중복 409·트랜잭션), 이름 수정·퇴사·복귀·비밀번호 재설정 |
| `test/instructor.e2e-spec.ts` | 강사 프로필 목록·수정·공개 전환, 내 강사 프로필, 사진 업로드 |
| `test/customer.e2e-spec.ts` | 고객 검색(번호 뒷자리·이름)·번호 가림·이번 주 가입·상세 |
| `test/account.e2e-spec.ts` | 내 이름·비밀번호 변경 |
| `test/home.e2e-spec.ts` | 역할별 홈 요약 |
| `test/permission.e2e-spec.ts` | 강사로 관리자 API 접근 403, 로그인 없이 401 (목록 기반) |
| `test/membership-product.e2e-spec.ts` | 회원권 상품 생성·판매 중지·재개 |
| `test/class-session.e2e-spec.ts` | 수업 일정 반복 생성(최대 12주)·강사 겹침·조회 권한·강사 변경·취소 |
| `test/consultation.e2e-spec.ts` | 상담 단계 이동·체험 배정·등록 완료(회원·회원권, 트랜잭션)·이탈·메모, 회원 검색·잔여 횟수 조정 |
| `test/performance.e2e-spec.ts` | 회원 1,000명·한 달 수업 300개에서 목록·시간표 1초 이내 |
| `test/seed.e2e-spec.ts` | 데모 시드 내용과 재실행 시 중복 없음 |

## API 요약

모든 응답은 `{ data: ... }`로 감싼다. 오류는 `{ data: { code, message } }`.

| 영역 | 엔드포인트 | 권한 |
| --- | --- | --- |
| 인증 | `POST /admins/auth/login`, `GET /admins/auth/me` | - / 로그인 |
| 내 정보 | `PUT /admins/staffs/me/name`, `PUT /admins/staffs/me/password` | 관리자·강사 |
| 홈 | `GET /admins/home/summary` (역할별 응답) | 관리자·강사 |
| 직원 | `GET /admins/staffs/search`, `GET /admins/staffs/:id`, `POST /admins/staffs`, `PUT /admins/staffs/:id/name·exit·reinstate·password` | 관리자 |
| 강사 프로필 | `GET /admins/instructors/search`, `GET·PUT /admins/instructors/:id`, `PUT /admins/instructors/:id/public`, `POST·DELETE /admins/instructors/:id/photo` | 관리자 |
| 내 강사 프로필 | `GET·PUT /admins/instructors/me`, `POST·DELETE /admins/instructors/me/photo` | 강사 |
| 고객 | `GET /admins/customers/search`, `GET /admins/customers/:id`, `GET /admins/customers/:id/phone` | 관리자 |
| 회원권 상품 | `GET·POST /admins/membership-products`, `PUT /admins/membership-products/:id/stop·resume` | 관리자 |
| 시간표 | `GET /admins/class-sessions?from&to`, `GET /admins/class-sessions/:id` (강사는 자기 수업만) / `POST`, `PUT /:id/instructor·cancel` | 관리자·강사 / 관리자 |
| 상담 CRM | `GET /admins/consultations/board`, `GET·POST /admins/consultations`, `PUT /:id/stage·assignee·trial-session`, `POST /:id/notes` | 관리자 |
| 회원·회원권 | `GET /admins/members/search`, `GET /admins/members/:id`, `PUT /admins/members/:id/memo`, `PUT /admins/memberships/:id/adjust` | 관리자 |

로그인은 JWT(발급 후 1일 고정 만료)이고, 요청마다 직원 상태를 확인해 퇴사한 직원의 기존 로그인을 끊는다.
업로드한 사진은 `uploads/`에 저장되고 `/uploads/...`로 제공된다 (`libs/storage`의 `FileStorage`를 바꾸면 S3 등으로 교체 가능).
