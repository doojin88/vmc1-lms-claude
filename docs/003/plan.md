# UC-003: 과제 상세 열람 - 모듈 설계

## 개요 (Overview)

| 모듈명 | 경로 | 설명 |
|--------|------|------|
| **Backend Modules** |
| Assignment Detail Route | `src/features/assignment/backend/route.ts` | 과제 상세 조회 API 엔드포인트 (기존 Assignment 라우터에 추가) |
| Assignment Detail Service | `src/features/assignment/backend/service.ts` | 과제 상세 정보 및 제출 현황 조회 로직 (기존 서비스에 추가) |
| Assignment Detail Schema | `src/features/assignment/backend/schema.ts` | 과제 상세 응답 스키마 정의 (기존 스키마 파일에 추가) |
| Assignment Detail Error | `src/features/assignment/backend/error.ts` | 과제 접근 관련 에러 코드 정의 (기존 에러 파일에 추가) |
| My Courses Route | `src/features/course/backend/route.ts` | 내 수강 코스 목록 조회 API |
| My Courses Service | `src/features/course/backend/service.ts` | 수강 중인 코스 목록 조회 로직 |
| My Courses Schema | `src/features/course/backend/schema.ts` | 내 코스 응답 스키마 |
| **Frontend Modules** |
| Assignment Detail Page | `src/app/(authenticated)/courses/[courseId]/assignments/[assignmentId]/page.tsx` | 과제 상세 페이지 |
| My Courses Page | `src/app/(authenticated)/my-courses/page.tsx` | 내 수강 코스 목록 페이지 |
| Assignment Detail Card | `src/features/assignment/components/AssignmentDetailCard.tsx` | 과제 상세 정보 표시 컴포넌트 |
| Assignment Metadata Badge | `src/features/assignment/components/AssignmentMetadataBadge.tsx` | 과제 메타데이터 뱃지 (지각 허용, 재제출 허용) |
| Deadline Indicator | `src/features/assignment/components/DeadlineIndicator.tsx` | 마감일 표시 컴포넌트 (D-day 계산) |
| Submission Status Card | `src/features/assignment/components/SubmissionStatusCard.tsx` | 제출 현황 표시 컴포넌트 |
| Submit Button | `src/features/assignment/components/SubmitButton.tsx` | 제출 버튼 (상태별 활성화/비활성화) |
| Course Card | `src/features/course/components/CourseCard.tsx` | 코스 카드 컴포넌트 |
| Assignment List Item | `src/features/assignment/components/AssignmentListItem.tsx` | 과제 목록 아이템 |
| useAssignmentDetail | `src/features/assignment/hooks/useAssignmentDetail.ts` | 과제 상세 조회 React Query 훅 |
| useMyCourses | `src/features/course/hooks/useMyCourses.ts` | 내 수강 코스 목록 React Query 훅 |
| useCourseAssignments | `src/features/assignment/hooks/useCourseAssignments.ts` | 코스별 과제 목록 React Query 훅 |
| **Shared Modules** |
| Assignment Status Types | `src/features/assignment/lib/types.ts` | 과제 상태 타입 정의 (기존 타입 파일에 추가) |
| Enrollment Guard | `src/features/enrollment/lib/guards.ts` | 수강 등록 검증 유틸 (기존 guard 파일 활용) |
| D-day Calculator | `src/features/assignment/lib/deadline-calculator.ts` | 마감일까지 남은 날짜 계산 유틸 (기존 유틸 활용) |
| Assignment Status Checker | `src/features/assignment/lib/status-checker.ts` | 과제 제출 가능 여부 판단 유틸 |

---

## 다이어그램 (Diagram)

```mermaid
flowchart TB
    subgraph Frontend
        MyCoursesPage[My Courses Page]
        AssignmentDetailPage[Assignment Detail Page]
        CourseCard[Course Card Component]
        AssignmentListItem[Assignment List Item]
        AssignmentDetailCard[Assignment Detail Card]
        DeadlineIndicator[Deadline Indicator]
        MetadataBadge[Metadata Badge]
        SubmissionStatusCard[Submission Status Card]
        SubmitButton[Submit Button]

        useMyCourses[useMyCourses Hook]
        useCourseAssignments[useCourseAssignments Hook]
        useAssignmentDetail[useAssignmentDetail Hook]
    end

    subgraph Backend
        MyCoursesRoute[My Courses Route]
        MyCoursesService[My Courses Service]
        MyCoursesSchema[My Courses Schema]

        AssignmentRoute[Assignment Route]
        AssignmentService[Assignment Service]
        AssignmentSchema[Assignment Schema]
        AssignmentError[Assignment Error]
    end

    subgraph Shared
        EnrollmentGuard[Enrollment Guard]
        DdayCalculator[D-day Calculator]
        StatusChecker[Status Checker]
        AssignmentTypes[Assignment Types]
    end

    subgraph Database
        CoursesTable[(courses)]
        EnrollmentsTable[(enrollments)]
        AssignmentsTable[(assignments)]
        SubmissionsTable[(submissions)]
    end

    %% Frontend Flow
    MyCoursesPage --> useMyCourses
    MyCoursesPage --> CourseCard

    AssignmentDetailPage --> useCourseAssignments
    AssignmentDetailPage --> useAssignmentDetail
    AssignmentDetailPage --> AssignmentListItem
    AssignmentDetailPage --> AssignmentDetailCard

    AssignmentDetailCard --> DeadlineIndicator
    AssignmentDetailCard --> MetadataBadge
    AssignmentDetailCard --> SubmissionStatusCard
    AssignmentDetailCard --> SubmitButton

    %% Hook to Backend
    useMyCourses --> MyCoursesRoute
    useCourseAssignments --> AssignmentRoute
    useAssignmentDetail --> AssignmentRoute

    %% Backend Flow
    MyCoursesRoute --> MyCoursesService
    MyCoursesRoute --> MyCoursesSchema
    MyCoursesService --> EnrollmentsTable
    MyCoursesService --> CoursesTable

    AssignmentRoute --> AssignmentService
    AssignmentRoute --> AssignmentSchema
    AssignmentRoute --> AssignmentError
    AssignmentService --> EnrollmentGuard
    AssignmentService --> AssignmentsTable
    AssignmentService --> SubmissionsTable

    %% Shared Utilities
    DeadlineIndicator --> DdayCalculator
    SubmitButton --> StatusChecker
    StatusChecker --> DdayCalculator

    AssignmentService --> AssignmentTypes
    AssignmentSchema --> AssignmentTypes
```

---

## 구현 계획 (Implementation Plan)

### 1. Backend Modules

#### 1.1 My Courses Route (`src/features/course/backend/route.ts`)
**목적**: 내 수강 코스 목록 조회 API 엔드포인트 제공

```typescript
// GET /api/my-courses
app.get('/my-courses', async (c) => {
  const supabase = c.get('supabase');
  const user = await supabase.auth.getUser();

  const result = await getMyCourses(supabase, user.data.user.id);
  return respond(c, result);
});
```

**Unit Tests**:
- 인증된 사용자의 수강 코스 목록 조회 성공
- 미인증 사용자 요청 시 401 오류 반환
- 수강 중인 코스가 없을 때 빈 배열 반환

---

#### 1.2 My Courses Service (`src/features/course/backend/service.ts`)
**목적**: enrollments 기반 코스 목록 조회 비즈니스 로직

```typescript
export const getMyCourses = async (
  client: SupabaseClient,
  userId: string
): Promise<HandlerResult<MyCoursesResponse, CourseServiceError, unknown>> => {
  const { data, error } = await client
    .from('enrollments')
    .select('courses(*)')
    .eq('user_id', userId);

  if (error) {
    return failure('DB_QUERY_FAILED', { dbError: error.message });
  }

  const courses = data.map(enrollment => enrollment.courses);
  return success({ courses });
};
```

**Unit Tests**:
- enrollments 테이블에서 user_id로 코스 목록 조회
- 조인된 courses 데이터 올바르게 매핑
- DB 오류 발생 시 적절한 에러 반환

---

#### 1.3 My Courses Schema (`src/features/course/backend/schema.ts`)
**목적**: 내 코스 응답 데이터 스키마 정의

```typescript
export const MyCoursesResponseSchema = z.object({
  courses: z.array(z.object({
    id: z.string().uuid(),
    title: z.string(),
    description: z.string().nullable(),
    instructor_id: z.string().uuid(),
    created_at: z.string(),
    updated_at: z.string(),
  })),
});

export type MyCoursesResponse = z.infer<typeof MyCoursesResponseSchema>;
```

**Unit Tests**:
- 유효한 코스 목록 데이터 파싱 성공
- 필수 필드 누락 시 validation 실패
- UUID 형식 검증

---

#### 1.4 Assignment Detail Route (`src/features/assignment/backend/route.ts`)
**목적**: 과제 상세 조회 및 코스별 과제 목록 API 추가

```typescript
// GET /api/assignments/:id
app.get('/assignments/:id', async (c) => {
  const supabase = c.get('supabase');
  const user = await supabase.auth.getUser();
  const assignmentId = c.req.param('id');

  const result = await getAssignmentDetail(supabase, user.data.user.id, assignmentId);
  return respond(c, result);
});

// GET /api/courses/:courseId/assignments
app.get('/courses/:courseId/assignments', async (c) => {
  const supabase = c.get('supabase');
  const user = await supabase.auth.getUser();
  const courseId = c.req.param('courseId');

  const result = await getCourseAssignments(supabase, user.data.user.id, courseId);
  return respond(c, result);
});
```

**Unit Tests**:
- 유효한 과제 ID로 상세 정보 조회 성공
- 존재하지 않는 과제 ID로 요청 시 404 오류
- 코스별 published 과제 목록만 조회
- 미등록 코스 과제 접근 시 403 오류

---

#### 1.5 Assignment Detail Service (`src/features/assignment/backend/service.ts`)
**목적**: 과제 상세 정보 및 제출 현황 조회 로직

```typescript
export const getAssignmentDetail = async (
  client: SupabaseClient,
  userId: string,
  assignmentId: string
): Promise<HandlerResult<AssignmentDetailResponse, AssignmentServiceError, unknown>> => {
  // 1. 과제 정보 조회 (published만)
  const { data: assignment, error: assignmentError } = await client
    .from('assignments')
    .select('*, courses(id)')
    .eq('id', assignmentId)
    .eq('status', 'published')
    .single();

  if (assignmentError || !assignment) {
    return failure('ASSIGNMENT_NOT_FOUND', { assignmentId });
  }

  // 2. 수강 등록 검증
  const { data: enrollment, error: enrollmentError } = await client
    .from('enrollments')
    .select('id')
    .eq('user_id', userId)
    .eq('course_id', assignment.courses.id)
    .single();

  if (enrollmentError || !enrollment) {
    return failure('NOT_ENROLLED', { courseId: assignment.courses.id });
  }

  // 3. 제출 현황 조회
  const { data: submission } = await client
    .from('submissions')
    .select('*')
    .eq('assignment_id', assignmentId)
    .eq('user_id', userId)
    .maybeSingle();

  return success({ assignment, submission: submission || null });
};

export const getCourseAssignments = async (
  client: SupabaseClient,
  userId: string,
  courseId: string
): Promise<HandlerResult<CourseAssignmentsResponse, AssignmentServiceError, unknown>> => {
  // 수강 등록 검증
  const { data: enrollment } = await client
    .from('enrollments')
    .select('id')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .single();

  if (!enrollment) {
    return failure('NOT_ENROLLED', { courseId });
  }

  // published 과제만 조회
  const { data: assignments, error } = await client
    .from('assignments')
    .select('*')
    .eq('course_id', courseId)
    .eq('status', 'published')
    .order('due_date', { ascending: true });

  if (error) {
    return failure('DB_QUERY_FAILED', { dbError: error.message });
  }

  return success({ assignments });
};
```

**Unit Tests**:
- published 상태 과제만 조회 검증
- draft 과제 접근 시 ASSIGNMENT_NOT_FOUND 오류
- 수강 미등록 시 NOT_ENROLLED 오류
- 제출 이력이 있으면 submission 포함, 없으면 null
- 코스별 과제 목록 마감일 오름차순 정렬 검증

---

#### 1.6 Assignment Detail Schema (`src/features/assignment/backend/schema.ts`)
**목적**: 과제 상세 응답 스키마 정의

```typescript
export const SubmissionSchema = z.object({
  id: z.string().uuid(),
  assignment_id: z.string().uuid(),
  user_id: z.string().uuid(),
  content_text: z.string(),
  content_link: z.string().url().nullable(),
  is_late: z.boolean(),
  status: z.enum(['submitted', 'graded', 'resubmission_required']),
  score: z.number().min(0).max(100).nullable(),
  feedback: z.string().nullable(),
  submitted_at: z.string(),
});

export const AssignmentDetailResponseSchema = z.object({
  assignment: z.object({
    id: z.string().uuid(),
    course_id: z.string().uuid(),
    title: z.string(),
    description: z.string().nullable(),
    due_date: z.string(),
    weight: z.number().min(0).max(100),
    allow_late: z.boolean(),
    allow_resubmit: z.boolean(),
    status: z.enum(['draft', 'published', 'closed']),
    created_at: z.string(),
  }),
  submission: SubmissionSchema.nullable(),
});

export const CourseAssignmentsResponseSchema = z.object({
  assignments: z.array(z.object({
    id: z.string().uuid(),
    title: z.string(),
    due_date: z.string(),
    weight: z.number(),
    status: z.enum(['draft', 'published', 'closed']),
  })),
});

export type AssignmentDetailResponse = z.infer<typeof AssignmentDetailResponseSchema>;
export type CourseAssignmentsResponse = z.infer<typeof CourseAssignmentsResponseSchema>;
```

**Unit Tests**:
- 유효한 과제 상세 데이터 파싱 성공
- submission이 null일 때 스키마 통과
- 유효하지 않은 status 값 거부
- weight 범위 검증 (0-100)

---

#### 1.7 Assignment Detail Error (`src/features/assignment/backend/error.ts`)
**목적**: 과제 접근 관련 에러 코드 정의

```typescript
export const AssignmentServiceErrorCode = {
  ASSIGNMENT_NOT_FOUND: 'ASSIGNMENT_NOT_FOUND',
  NOT_ENROLLED: 'NOT_ENROLLED',
  DB_QUERY_FAILED: 'DB_QUERY_FAILED',
} as const;

export type AssignmentServiceError =
  | typeof AssignmentServiceErrorCode.ASSIGNMENT_NOT_FOUND
  | typeof AssignmentServiceErrorCode.NOT_ENROLLED
  | typeof AssignmentServiceErrorCode.DB_QUERY_FAILED;
```

**Unit Tests**:
- 에러 코드 상수 정의 검증
- 타입 시스템 올바르게 작동

---

### 2. Frontend Modules

#### 2.1 My Courses Page (`src/app/(authenticated)/my-courses/page.tsx`)
**목적**: 내 수강 코스 목록 페이지

```typescript
'use client';

import { useMyCourses } from '@/features/course/hooks/useMyCourses';
import { CourseCard } from '@/features/course/components/CourseCard';

export default async function MyCoursesPage() {
  const { data, isLoading, error } = useMyCourses();

  if (isLoading) return <div>로딩 중...</div>;
  if (error) return <div>오류가 발생했습니다</div>;

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">내 수강 코스</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.courses.map(course => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>
    </div>
  );
}
```

**QA Sheet**:
- [ ] 코스 목록이 그리드로 표시되는가?
- [ ] 로딩 상태가 표시되는가?
- [ ] 오류 발생 시 메시지가 표시되는가?
- [ ] 수강 중인 코스가 없을 때 적절한 안내가 표시되는가?

---

#### 2.2 Assignment Detail Page (`src/app/(authenticated)/courses/[courseId]/assignments/[assignmentId]/page.tsx`)
**목적**: 과제 상세 페이지

```typescript
'use client';

import { useAssignmentDetail } from '@/features/assignment/hooks/useAssignmentDetail';
import { useCourseAssignments } from '@/features/assignment/hooks/useCourseAssignments';
import { AssignmentDetailCard } from '@/features/assignment/components/AssignmentDetailCard';
import { AssignmentListItem } from '@/features/assignment/components/AssignmentListItem';

export default async function AssignmentDetailPage({
  params,
}: {
  params: Promise<{ courseId: string; assignmentId: string }>;
}) {
  const { courseId, assignmentId } = await params;

  const { data: assignmentList } = useCourseAssignments(courseId);
  const { data, isLoading, error } = useAssignmentDetail(assignmentId);

  if (isLoading) return <div>로딩 중...</div>;
  if (error) return <div>과제를 불러올 수 없습니다</div>;

  return (
    <div className="container mx-auto p-4">
      <aside className="w-64">
        <h2 className="font-bold mb-2">과제 목록</h2>
        {assignmentList?.assignments.map(assignment => (
          <AssignmentListItem
            key={assignment.id}
            assignment={assignment}
            isActive={assignment.id === assignmentId}
          />
        ))}
      </aside>
      <main className="flex-1">
        <AssignmentDetailCard
          assignment={data.assignment}
          submission={data.submission}
        />
      </main>
    </div>
  );
}
```

**QA Sheet**:
- [ ] 과제 목록이 사이드바에 표시되는가?
- [ ] 현재 선택된 과제가 강조 표시되는가?
- [ ] 과제 상세 정보가 올바르게 표시되는가?
- [ ] 미등록 코스 접근 시 403 오류 처리되는가?

---

#### 2.3 Assignment Detail Card (`src/features/assignment/components/AssignmentDetailCard.tsx`)
**목적**: 과제 상세 정보 표시 컴포넌트

```typescript
'use client';

import { DeadlineIndicator } from './DeadlineIndicator';
import { AssignmentMetadataBadge } from './AssignmentMetadataBadge';
import { SubmissionStatusCard } from './SubmissionStatusCard';
import { SubmitButton } from './SubmitButton';

interface AssignmentDetailCardProps {
  assignment: {
    id: string;
    title: string;
    description: string | null;
    due_date: string;
    weight: number;
    allow_late: boolean;
    allow_resubmit: boolean;
    status: 'draft' | 'published' | 'closed';
  };
  submission: {
    content_text: string;
    content_link: string | null;
    status: 'submitted' | 'graded' | 'resubmission_required';
    score: number | null;
    feedback: string | null;
  } | null;
}

export function AssignmentDetailCard({ assignment, submission }: AssignmentDetailCardProps) {
  return (
    <div className="border rounded-lg p-6">
      <h1 className="text-3xl font-bold mb-2">{assignment.title}</h1>

      <div className="flex gap-2 mb-4">
        <DeadlineIndicator dueDate={assignment.due_date} />
        <AssignmentMetadataBadge
          allowLate={assignment.allow_late}
          allowResubmit={assignment.allow_resubmit}
        />
        <span className="text-sm text-gray-600">배점: {assignment.weight}%</span>
      </div>

      <p className="text-gray-700 mb-6">{assignment.description}</p>

      {submission && (
        <SubmissionStatusCard submission={submission} />
      )}

      <SubmitButton
        assignmentId={assignment.id}
        assignmentStatus={assignment.status}
        dueDate={assignment.due_date}
        allowLate={assignment.allow_late}
        allowResubmit={assignment.allow_resubmit}
        hasSubmission={!!submission}
      />
    </div>
  );
}
```

**QA Sheet**:
- [ ] 과제 제목, 설명이 표시되는가?
- [ ] 마감일 인디케이터가 정확하게 표시되는가?
- [ ] 메타데이터 뱃지 (지각/재제출 허용)가 표시되는가?
- [ ] 점수 비중이 표시되는가?
- [ ] 제출 이력이 있으면 제출 현황 카드가 표시되는가?

---

#### 2.4 Deadline Indicator (`src/features/assignment/components/DeadlineIndicator.tsx`)
**목적**: 마감일 표시 컴포넌트 (D-day 계산)

```typescript
'use client';

import { calculateDday } from '@/features/assignment/lib/deadline-calculator';

interface DeadlineIndicatorProps {
  dueDate: string;
}

export function DeadlineIndicator({ dueDate }: DeadlineIndicatorProps) {
  const { dday, isPast } = calculateDday(dueDate);

  return (
    <span className={`text-sm font-medium ${isPast ? 'text-red-600' : 'text-blue-600'}`}>
      {isPast ? '마감됨' : `D-${dday}`}
    </span>
  );
}
```

**QA Sheet**:
- [ ] D-day가 정확하게 계산되는가?
- [ ] 마감일이 지났을 때 "마감됨" 표시되는가?
- [ ] 마감일 전/후에 따라 색상이 변경되는가?

---

#### 2.5 Assignment Metadata Badge (`src/features/assignment/components/AssignmentMetadataBadge.tsx`)
**목적**: 과제 메타데이터 뱃지 표시

```typescript
'use client';

interface AssignmentMetadataBadgeProps {
  allowLate: boolean;
  allowResubmit: boolean;
}

export function AssignmentMetadataBadge({ allowLate, allowResubmit }: AssignmentMetadataBadgeProps) {
  return (
    <div className="flex gap-1">
      {allowLate && (
        <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
          지각 허용
        </span>
      )}
      {allowResubmit && (
        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
          재제출 가능
        </span>
      )}
    </div>
  );
}
```

**QA Sheet**:
- [ ] allow_late가 true일 때 "지각 허용" 뱃지가 표시되는가?
- [ ] allow_resubmit가 true일 때 "재제출 가능" 뱃지가 표시되는가?
- [ ] 둘 다 false일 때 아무것도 표시되지 않는가?

---

#### 2.6 Submission Status Card (`src/features/assignment/components/SubmissionStatusCard.tsx`)
**목적**: 제출 현황 표시 컴포넌트

```typescript
'use client';

interface SubmissionStatusCardProps {
  submission: {
    content_text: string;
    content_link: string | null;
    status: 'submitted' | 'graded' | 'resubmission_required';
    score: number | null;
    feedback: string | null;
  };
}

export function SubmissionStatusCard({ submission }: SubmissionStatusCardProps) {
  return (
    <div className="border-l-4 border-blue-500 bg-blue-50 p-4 mb-4">
      <h3 className="font-semibold mb-2">제출 내역</h3>
      <p className="text-sm text-gray-700 mb-2">{submission.content_text}</p>
      {submission.content_link && (
        <a href={submission.content_link} className="text-blue-600 text-sm underline">
          첨부 링크
        </a>
      )}

      {submission.status === 'graded' && submission.score !== null && (
        <div className="mt-4 border-t pt-4">
          <p className="font-semibold">점수: {submission.score}점</p>
          {submission.feedback && (
            <p className="text-sm text-gray-600 mt-2">피드백: {submission.feedback}</p>
          )}
        </div>
      )}
    </div>
  );
}
```

**QA Sheet**:
- [ ] 제출한 텍스트 내용이 표시되는가?
- [ ] 링크가 있으면 클릭 가능한 링크로 표시되는가?
- [ ] 채점 완료 시 점수와 피드백이 표시되는가?
- [ ] 채점 전에는 점수/피드백 영역이 표시되지 않는가?

---

#### 2.7 Submit Button (`src/features/assignment/components/SubmitButton.tsx`)
**목적**: 제출 버튼 (상태별 활성화/비활성화)

```typescript
'use client';

import { useRouter } from 'next/navigation';
import { checkSubmissionAvailability } from '@/features/assignment/lib/status-checker';

interface SubmitButtonProps {
  assignmentId: string;
  assignmentStatus: 'draft' | 'published' | 'closed';
  dueDate: string;
  allowLate: boolean;
  allowResubmit: boolean;
  hasSubmission: boolean;
}

export function SubmitButton({
  assignmentId,
  assignmentStatus,
  dueDate,
  allowLate,
  allowResubmit,
  hasSubmission,
}: SubmitButtonProps) {
  const router = useRouter();
  const { canSubmit, message } = checkSubmissionAvailability({
    assignmentStatus,
    dueDate,
    allowLate,
    allowResubmit,
    hasSubmission,
  });

  const handleClick = () => {
    router.push(`/assignments/${assignmentId}/submit`);
  };

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={!canSubmit}
        className={`px-4 py-2 rounded ${
          canSubmit
            ? 'bg-blue-600 text-white hover:bg-blue-700'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
      >
        {hasSubmission && allowResubmit ? '재제출하기' : '제출하기'}
      </button>
      {!canSubmit && message && (
        <p className="text-sm text-red-600 mt-2">{message}</p>
      )}
    </div>
  );
}
```

**QA Sheet**:
- [ ] closed 상태일 때 버튼이 비활성화되는가?
- [ ] 마감일 전에는 버튼이 활성화되는가?
- [ ] 마감일 후 + allow_late=false일 때 비활성화되는가?
- [ ] 마감일 후 + allow_late=true일 때 활성화되는가?
- [ ] 제출 이력이 있고 재제출 가능하면 "재제출하기" 표시되는가?

---

#### 2.8 Course Card (`src/features/course/components/CourseCard.tsx`)
**목적**: 코스 카드 컴포넌트

```typescript
'use client';

import Link from 'next/link';

interface CourseCardProps {
  course: {
    id: string;
    title: string;
    description: string | null;
  };
}

export function CourseCard({ course }: CourseCardProps) {
  return (
    <Link href={`/courses/${course.id}/assignments`}>
      <div className="border rounded-lg p-4 hover:shadow-lg transition">
        <h3 className="font-bold text-lg mb-2">{course.title}</h3>
        <p className="text-sm text-gray-600">{course.description}</p>
      </div>
    </Link>
  );
}
```

**QA Sheet**:
- [ ] 코스 제목과 설명이 표시되는가?
- [ ] 클릭 시 해당 코스의 과제 목록 페이지로 이동하는가?
- [ ] hover 시 그림자 효과가 적용되는가?

---

#### 2.9 Assignment List Item (`src/features/assignment/components/AssignmentListItem.tsx`)
**목적**: 과제 목록 아이템

```typescript
'use client';

import Link from 'next/link';
import { DeadlineIndicator } from './DeadlineIndicator';

interface AssignmentListItemProps {
  assignment: {
    id: string;
    title: string;
    due_date: string;
    status: 'draft' | 'published' | 'closed';
  };
  isActive: boolean;
}

export function AssignmentListItem({ assignment, isActive }: AssignmentListItemProps) {
  return (
    <Link
      href={`/assignments/${assignment.id}`}
      className={`block p-2 rounded mb-1 ${
        isActive ? 'bg-blue-100 font-semibold' : 'hover:bg-gray-100'
      }`}
    >
      <div className="flex justify-between items-center">
        <span className="text-sm">{assignment.title}</span>
        <DeadlineIndicator dueDate={assignment.due_date} />
      </div>
    </Link>
  );
}
```

**QA Sheet**:
- [ ] 과제 제목과 마감일이 표시되는가?
- [ ] 현재 선택된 과제가 파란색 배경으로 강조되는가?
- [ ] 클릭 시 해당 과제 상세 페이지로 이동하는가?

---

#### 2.10 useMyCourses Hook (`src/features/course/hooks/useMyCourses.ts`)
**목적**: 내 수강 코스 목록 React Query 훅

```typescript
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';

export const useMyCourses = () => {
  return useQuery({
    queryKey: ['my-courses'],
    queryFn: async () => {
      const response = await apiClient.get('/api/my-courses');
      return response.data;
    },
  });
};
```

**Unit Tests**:
- API 요청이 올바른 엔드포인트로 전송되는지 확인
- 응답 데이터가 올바르게 파싱되는지 확인
- 오류 발생 시 적절한 에러 처리

---

#### 2.11 useCourseAssignments Hook (`src/features/assignment/hooks/useCourseAssignments.ts`)
**목적**: 코스별 과제 목록 React Query 훅

```typescript
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';

export const useCourseAssignments = (courseId: string) => {
  return useQuery({
    queryKey: ['course-assignments', courseId],
    queryFn: async () => {
      const response = await apiClient.get(`/api/courses/${courseId}/assignments`);
      return response.data;
    },
    enabled: !!courseId,
  });
};
```

**Unit Tests**:
- courseId가 없으면 쿼리가 실행되지 않는지 확인
- API 요청이 올바른 courseId로 전송되는지 확인
- 응답 데이터가 올바르게 파싱되는지 확인

---

#### 2.12 useAssignmentDetail Hook (`src/features/assignment/hooks/useAssignmentDetail.ts`)
**목적**: 과제 상세 조회 React Query 훅

```typescript
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';

export const useAssignmentDetail = (assignmentId: string) => {
  return useQuery({
    queryKey: ['assignment-detail', assignmentId],
    queryFn: async () => {
      const response = await apiClient.get(`/api/assignments/${assignmentId}`);
      return response.data;
    },
    enabled: !!assignmentId,
  });
};
```

**Unit Tests**:
- assignmentId가 없으면 쿼리가 실행되지 않는지 확인
- API 요청이 올바른 assignmentId로 전송되는지 확인
- 응답 데이터가 올바르게 파싱되는지 확인

---

### 3. Shared Modules

#### 3.1 Assignment Status Types (`src/features/assignment/lib/types.ts`)
**목적**: 과제 상태 타입 정의

```typescript
export type AssignmentStatus = 'draft' | 'published' | 'closed';
export type SubmissionStatus = 'submitted' | 'graded' | 'resubmission_required';

export interface AssignmentDetail {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  due_date: string;
  weight: number;
  allow_late: boolean;
  allow_resubmit: boolean;
  status: AssignmentStatus;
  created_at: string;
}

export interface Submission {
  id: string;
  assignment_id: string;
  user_id: string;
  content_text: string;
  content_link: string | null;
  is_late: boolean;
  status: SubmissionStatus;
  score: number | null;
  feedback: string | null;
  submitted_at: string;
}
```

**Unit Tests**:
- 타입 정의가 올바르게 작동하는지 컴파일 타임 검증

---

#### 3.2 Enrollment Guard (`src/features/enrollment/lib/guards.ts`)
**목적**: 수강 등록 검증 유틸 (기존 파일 활용)

```typescript
import { SupabaseClient } from '@supabase/supabase-js';

export const checkEnrollment = async (
  client: SupabaseClient,
  userId: string,
  courseId: string
): Promise<boolean> => {
  const { data, error } = await client
    .from('enrollments')
    .select('id')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .single();

  return !error && !!data;
};
```

**Unit Tests**:
- 등록된 학습자일 때 true 반환
- 미등록 학습자일 때 false 반환
- DB 오류 발생 시 false 반환

---

#### 3.3 D-day Calculator (`src/features/assignment/lib/deadline-calculator.ts`)
**목적**: 마감일까지 남은 날짜 계산 유틸

```typescript
import { differenceInDays, isPast } from 'date-fns';

export const calculateDday = (dueDate: string): { dday: number; isPast: boolean } => {
  const due = new Date(dueDate);
  const now = new Date();
  const dday = differenceInDays(due, now);

  return {
    dday: Math.max(0, dday),
    isPast: isPast(due),
  };
};
```

**Unit Tests**:
- 마감일이 3일 후일 때 dday=3 반환
- 마감일이 지났을 때 isPast=true 반환
- 마감일이 오늘일 때 dday=0 반환

---

#### 3.4 Assignment Status Checker (`src/features/assignment/lib/status-checker.ts`)
**목적**: 과제 제출 가능 여부 판단 유틸

```typescript
import { isPastDeadline } from './deadline-calculator';

interface StatusCheckParams {
  assignmentStatus: 'draft' | 'published' | 'closed';
  dueDate: string;
  allowLate: boolean;
  allowResubmit: boolean;
  hasSubmission: boolean;
}

interface StatusCheckResult {
  canSubmit: boolean;
  message: string | null;
}

export const checkSubmissionAvailability = ({
  assignmentStatus,
  dueDate,
  allowLate,
  allowResubmit,
  hasSubmission,
}: StatusCheckParams): StatusCheckResult => {
  if (assignmentStatus === 'closed') {
    return { canSubmit: false, message: '마감된 과제는 제출할 수 없습니다' };
  }

  if (assignmentStatus === 'draft') {
    return { canSubmit: false, message: '아직 공개되지 않은 과제입니다' };
  }

  const isPast = isPastDeadline(dueDate);

  if (!isPast) {
    return { canSubmit: true, message: null };
  }

  if (isPast && allowLate) {
    return { canSubmit: true, message: '지각 제출입니다' };
  }

  if (hasSubmission && allowResubmit) {
    return { canSubmit: true, message: null };
  }

  return { canSubmit: false, message: '제출 기간이 종료되었습니다' };
};

export const isPastDeadline = (dueDate: string): boolean => {
  return new Date(dueDate) < new Date();
};
```

**Unit Tests**:
- closed 상태일 때 canSubmit=false 반환
- 마감일 전 published 상태일 때 canSubmit=true 반환
- 마감일 후 + allow_late=true일 때 canSubmit=true 반환
- 마감일 후 + allow_late=false일 때 canSubmit=false 반환
- 제출 이력 + allow_resubmit=true일 때 canSubmit=true 반환

---

## 구현 우선순위

1. **Phase 1: Backend Foundation**
   - My Courses API 구현
   - Assignment Detail API 구현
   - 수강 등록 검증 로직

2. **Phase 2: Frontend Core**
   - My Courses 페이지
   - Assignment Detail 페이지
   - React Query 훅

3. **Phase 3: UI Components**
   - 과제 상세 카드
   - 제출 현황 카드
   - 마감일 인디케이터

4. **Phase 4: Business Logic**
   - D-day 계산기
   - 제출 가능 여부 체커
   - 상태별 UI 로직

---

## 의존성 모듈

- `src/features/enrollment/backend/*` (수강 등록 검증)
- `src/features/course/backend/*` (코스 정보 조회)
- `src/features/assignment/backend/*` (과제 정보 조회)
- `src/lib/remote/api-client` (HTTP 클라이언트)
- `date-fns` (날짜 계산)
