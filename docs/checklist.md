# LMS 프로젝트 작업 체크리스트

## 완료된 작업

### 1. 프로젝트 기획 및 설계 단계

#### ✅ 데이터베이스 설계 (2025-10-05)
- [x] 유저플로우 기반 데이터 흐름 분석
- [x] PostgreSQL 데이터베이스 스키마 설계
  - profiles (사용자 프로필)
  - terms_agreements (약관 동의)
  - courses (코스)
  - enrollments (수강 신청)
  - assignments (과제)
  - submissions (과제 제출)
- [x] 인덱스 최적화 (9개 인덱스)
- [x] 트리거 설정 (updated_at 자동 갱신)
- [x] 문서화: `/docs/database.md`
- [x] 마이그레이션 파일: `/supabase/migrations/0002_create_lms_schema.sql`

#### ✅ Use Case 명세서 작성 (2025-10-05)
- [x] UC-001: 회원가입 & 온보딩 (`/docs/001/spec.md`)
- [x] UC-002: 코스 탐색 & 수강신청 (`/docs/002/spec.md`)
- [x] UC-003: 과제 상세 열람 (`/docs/003/spec.md`)
- [x] UC-004: 과제 제출 (`/docs/004/spec.md`)
- [x] UC-005: 과제 채점 & 피드백 (`/docs/005/spec.md`)
- [x] UC-006: Assignment 게시/마감 (`/docs/006/spec.md`)
- [x] UC-007: 성적 & 피드백 열람 (`/docs/007/spec.md`)

#### ✅ 모듈 설계 문서 작성 (2025-10-05)
- [x] UC-001 모듈 설계 (`/docs/001/plan.md`)
  - Backend: Auth Route/Service/Schema/Error
  - Frontend: 회원가입 폼, 약관 동의, 역할 선택
  - Shared: Phone Validator, Password Strength Checker

- [x] UC-002 모듈 설계 (`/docs/002/plan.md`)
  - Backend: Course Route/Service, Enrollment Route/Service
  - Frontend: 코스 목록/상세 페이지, 수강신청 폼
  - Shared: Enrollment Guard, Query Params Builder

- [x] UC-003 모듈 설계 (`/docs/003/plan.md`)
  - Backend: Assignment Detail API, My Courses API
  - Frontend: 과제 상세 페이지, 내 코스 페이지
  - Shared: D-day Calculator, Status Checker

- [x] UC-004 모듈 설계 (`/docs/004/plan.md`)
  - Backend: Submission Route/Service/Schema/Error
  - Frontend: 과제 제출 폼, 제출 현황
  - Shared: URL Validator, Deadline Checker

- [x] UC-005 모듈 설계 (`/docs/005/plan.md`)
  - Backend: Grading Route/Service/Schema/Error
  - Frontend: 채점 폼, 제출물 목록
  - Shared: Score Validator, Instructor Guard

- [x] UC-006 모듈 설계 (`/docs/006/plan.md`)
  - Backend: Assignment CRUD, Batch Job (자동 마감)
  - Frontend: 과제 생성/수정 폼, 상태 뱃지
  - Shared: Weight Validator, Assignment Constants

- [x] UC-007 모듈 설계 (`/docs/007/plan.md`)
  - Backend: Grades Route/Service/Schema/Error
  - Frontend: 성적 페이지, 코스별 성적 카드
  - Shared: Grade Calculator, Progress Calculator

---

## 다음 작업 예정

### 2. 개발 환경 설정
- [ ] Supabase 프로젝트 설정 확인
- [ ] 마이그레이션 실행 (`0002_create_lms_schema.sql`)
- [ ] 환경 변수 설정 (.env.local)
- [ ] 개발 서버 실행 및 동작 확인

### 3. 백엔드 구현 (Feature 순서대로)

#### UC-001: 회원가입 & 온보딩
- [ ] Auth Backend 구현
  - [ ] `src/features/auth/backend/route.ts`
  - [ ] `src/features/auth/backend/service.ts`
  - [ ] `src/features/auth/backend/schema.ts`
  - [ ] `src/features/auth/backend/error.ts`
  - [ ] Unit Tests 작성
- [ ] Profile Backend 구현
  - [ ] `src/features/profile/backend/route.ts`
  - [ ] `src/features/profile/backend/service.ts`
  - [ ] Unit Tests 작성

#### UC-002: 코스 탐색 & 수강신청
- [ ] Course Backend 구현
  - [ ] `src/features/course/backend/route.ts`
  - [ ] `src/features/course/backend/service.ts`
  - [ ] `src/features/course/backend/schema.ts`
  - [ ] Unit Tests 작성
- [ ] Enrollment Backend 구현
  - [ ] `src/features/enrollment/backend/route.ts`
  - [ ] `src/features/enrollment/backend/service.ts`
  - [ ] `src/features/enrollment/backend/schema.ts`
  - [ ] Unit Tests 작성

#### UC-003: 과제 상세 열람
- [ ] Assignment Backend (상세 조회) 구현
  - [ ] `src/features/assignment/backend/route.ts` (GET endpoints 추가)
  - [ ] `src/features/assignment/backend/service.ts` (상세 조회 로직)
  - [ ] Unit Tests 작성
- [ ] My Courses Backend 구현
  - [ ] `src/features/course/backend/route.ts` (내 코스 API 추가)
  - [ ] Unit Tests 작성

#### UC-004: 과제 제출
- [ ] Submission Backend 구현
  - [ ] `src/features/submission/backend/route.ts`
  - [ ] `src/features/submission/backend/service.ts`
  - [ ] `src/features/submission/backend/schema.ts`
  - [ ] `src/features/submission/backend/error.ts`
  - [ ] Unit Tests 작성

#### UC-005: 과제 채점 & 피드백
- [ ] Grading Backend 구현
  - [ ] `src/features/grading/backend/route.ts`
  - [ ] `src/features/grading/backend/service.ts`
  - [ ] `src/features/grading/backend/schema.ts`
  - [ ] Unit Tests 작성

#### UC-006: Assignment 게시/마감
- [ ] Assignment CRUD Backend 구현
  - [ ] `src/features/assignment/backend/route.ts` (CRUD endpoints)
  - [ ] `src/features/assignment/backend/service.ts` (생성/수정/삭제)
  - [ ] Unit Tests 작성
- [ ] Batch Job 구현
  - [ ] `src/features/assignment/backend/batch-close-job.ts`
  - [ ] Cron 설정 (Vercel Cron 또는 Supabase Edge Functions)

#### UC-007: 성적 & 피드백 열람
- [ ] Grades Backend 구현
  - [ ] `src/features/grades/backend/route.ts`
  - [ ] `src/features/grades/backend/service.ts`
  - [ ] `src/features/grades/backend/schema.ts`
  - [ ] Unit Tests 작성

### 4. 프론트엔드 구현

#### UC-001: 회원가입 & 온보딩
- [ ] 회원가입 페이지 (`/signup/page.tsx`)
- [ ] 약관 동의 컴포넌트
- [ ] 역할 선택 컴포넌트
- [ ] React Query 훅 구현
- [ ] QA 테스트

#### UC-002: 코스 탐색 & 수강신청
- [ ] 코스 목록 페이지 (`/courses/page.tsx`)
- [ ] 코스 상세 페이지 (`/courses/[id]/page.tsx`)
- [ ] 수강신청 컴포넌트
- [ ] React Query 훅 구현
- [ ] QA 테스트

#### UC-003: 과제 상세 열람
- [ ] 내 코스 페이지 (`/my-courses/page.tsx`)
- [ ] 과제 상세 페이지 (`/courses/[courseId]/assignments/[assignmentId]/page.tsx`)
- [ ] 과제 상세 카드 컴포넌트
- [ ] 마감일 인디케이터 컴포넌트
- [ ] React Query 훅 구현
- [ ] QA 테스트

#### UC-004: 과제 제출
- [ ] 과제 제출 페이지 (`/assignments/[id]/submit/page.tsx`)
- [ ] 제출 폼 컴포넌트
- [ ] 제출 현황 컴포넌트
- [ ] React Query 훅 구현
- [ ] QA 테스트

#### UC-005: 과제 채점 & 피드백
- [ ] 채점 페이지 (`/instructor/grading/[submissionId]/page.tsx`)
- [ ] 제출물 목록 페이지
- [ ] 채점 폼 컴포넌트
- [ ] React Query 훅 구현
- [ ] QA 테스트

#### UC-006: Assignment 게시/마감
- [ ] 과제 생성 페이지 (`/instructor/assignments/new/page.tsx`)
- [ ] 과제 수정 페이지 (`/instructor/assignments/[id]/edit/page.tsx`)
- [ ] 과제 관리 목록 페이지
- [ ] 과제 폼 컴포넌트
- [ ] React Query 훅 구현
- [ ] QA 테스트

#### UC-007: 성적 & 피드백 열람
- [ ] 내 성적 페이지 (`/my-grades/page.tsx`)
- [ ] 코스별 성적 카드 컴포넌트
- [ ] 피드백 모달 컴포넌트
- [ ] React Query 훅 구현
- [ ] QA 테스트

### 5. Shared Modules 구현
- [ ] Validators (Phone, Password, Email, URL, Score, Weight)
- [ ] Guards (Enrollment, Instructor, Learner)
- [ ] Calculators (D-day, Grade, Progress, Deadline)
- [ ] Constants (Assignment Status, Submission Status, Role)
- [ ] Type Definitions

### 6. 통합 테스트 및 QA
- [ ] E2E 테스트 시나리오 작성
- [ ] 전체 유저 플로우 테스트
- [ ] 접근 권한 테스트 (Learner/Instructor 분리)
- [ ] 에러 케이스 테스트
- [ ] 성능 테스트

### 7. 배포 준비
- [ ] 프로덕션 환경 변수 설정
- [ ] Supabase 프로덕션 마이그레이션
- [ ] Vercel 배포 설정
- [ ] 모니터링 설정

---

## 기술 스택

### Frontend
- Next.js 15 (App Router)
- React 19
- TypeScript
- TailwindCSS
- shadcn/ui
- React Query (@tanstack/react-query)
- React Hook Form
- Zod (validation)
- date-fns (날짜 처리)

### Backend
- Hono (API framework)
- Supabase (Database + Auth)
- PostgreSQL
- Zod (schema validation)

### Tools
- ESLint
- Prettier
- Supabase CLI

---

## 참고 문서
- [Database Schema](/docs/database.md)
- [User Flow](/docs/userflow.md)
- [Codebase Guidelines](/CLAUDE.md)
- Use Case Specifications: `/docs/00X/spec.md`
- Module Design Plans: `/docs/00X/plan.md`
