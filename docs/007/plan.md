# UC-007: 성적 & 피드백 열람 - Implementation Plan

## 개요

### Backend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Grades Route | `src/features/grades/backend/route.ts` | 성적 조회 API 엔드포인트 |
| Grades Service | `src/features/grades/backend/service.ts` | 성적 조회 및 계산 로직 |
| Grades Schema | `src/features/grades/backend/schema.ts` | 성적 응답 스키마 |
| Grades Error | `src/features/grades/backend/error.ts` | 성적 관련 에러 코드 |

### Frontend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Grades Page | `src/app/(protected)/grades/page.tsx` | 성적 페이지 |
| Course Grades Card | `src/features/grades/components/course-grades-card.tsx` | 코스별 성적 카드 |
| Assignment Grade Row | `src/features/grades/components/assignment-grade-row.tsx` | 과제별 성적 행 |
| Grade Summary | `src/features/grades/components/grade-summary.tsx` | 성적 요약 컴포넌트 |
| Feedback Modal | `src/features/grades/components/feedback-modal.tsx` | 피드백 상세 모달 |
| useMyGrades Hook | `src/features/grades/hooks/useMyGrades.ts` | 내 성적 조회 hook |

### Shared Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Grades Types | `src/features/grades/types.ts` | 성적 타입 정의 |
| Grade Calculator | `src/lib/utils/grade-calculator.ts` | 성적 계산 유틸리티 |
| Progress Calculator | `src/lib/utils/progress-calculator.ts` | 진행률 계산 유틸리티 |

## Diagram

```mermaid
graph TB
    subgraph "Frontend - Learner"
        GP[Grades Page]
        CGC[Course Grades Card]
        AGR[Assignment Grade Row]
        GS[Grade Summary]
        FM[Feedback Modal]
        UMG[useMyGrades Hook]

        GP --> CGC
        CGC --> AGR
        CGC --> GS
        AGR --> FM
        GP --> UMG
    end

    subgraph Backend
        GR[Grades Route]
        GSV[Grades Service]
        GSC[Grades Schema]
        GE[Grades Error]

        GR --> GSV
        GR --> GSC
        GSV --> GE
    end

    subgraph Shared
        GT[Grades Types]
        GC[Grade Calculator]
        PC[Progress Calculator]
    end

    subgraph Database
        ENROLL[enrollments]
        COURSES[courses]
        ASSIGN[assignments]
        SUBS[submissions]
    end

    UMG -->|GET /api/grades/my| GR

    GSV --> ENROLL
    GSV --> COURSES
    GSV --> ASSIGN
    GSV --> SUBS
    CGC --> GC
    GS --> PC
```

## Implementation Plan

### 1. Shared Modules

#### 1.1 Grades Types (`src/features/grades/types.ts`)
**기능**: 성적 타입 정의
```typescript
export interface AssignmentGrade {
  assignmentId: string;
  assignmentTitle: string;
  weight: number;
  dueDate: string;
  submissionStatus: 'not_submitted' | 'submitted' | 'late' | 'graded' | 'resubmission_required';
  isLate: boolean;
  score: number | null;
  feedback: string | null;
  submittedAt: string | null;
}

export interface CourseGrade {
  courseId: string;
  courseTitle: string;
  instructorName: string;
  assignments: AssignmentGrade[];
  totalScore: number | null;
  progress: {
    submitted: number;
    total: number;
    percentage: number;
  };
}

export interface MyGradesResponse {
  courses: CourseGrade[];
}
```

#### 1.2 Grade Calculator (`src/lib/utils/grade-calculator.ts`)
**기능**: 성적 계산
```typescript
export interface GradeInput {
  score: number | null;
  weight: number;
  status: string;
}

export const calculateTotalScore = (grades: GradeInput[]): number | null => {
  const gradedItems = grades.filter(g => g.status === 'graded' && g.score !== null);

  if (gradedItems.length === 0) {
    return null;
  }

  const total = gradedItems.reduce((sum, item) => {
    return sum + (item.score! * item.weight / 100);
  }, 0);

  return Math.round(total * 100) / 100;
};

export const calculateWeightedAverage = (items: { score: number; weight: number }[]): number => {
  if (items.length === 0) return 0;

  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight === 0) return 0;

  const weightedSum = items.reduce((sum, item) => sum + (item.score * item.weight), 0);
  return Math.round((weightedSum / totalWeight) * 100) / 100;
};
```

**Unit Test**:
```typescript
describe('Grade Calculator', () => {
  describe('calculateTotalScore', () => {
    it('should calculate weighted total score', () => {
      const grades = [
        { score: 80, weight: 30, status: 'graded' },
        { score: 90, weight: 40, status: 'graded' },
        { score: 100, weight: 30, status: 'graded' },
      ];
      const total = calculateTotalScore(grades);
      expect(total).toBe(90); // (80*0.3 + 90*0.4 + 100*0.3)
    });

    it('should return null if no graded items', () => {
      const grades = [
        { score: null, weight: 50, status: 'submitted' },
        { score: null, weight: 50, status: 'submitted' },
      ];
      const total = calculateTotalScore(grades);
      expect(total).toBeNull();
    });

    it('should exclude non-graded items', () => {
      const grades = [
        { score: 80, weight: 50, status: 'graded' },
        { score: null, weight: 50, status: 'submitted' },
      ];
      const total = calculateTotalScore(grades);
      expect(total).toBe(40); // 80 * 0.5
    });
  });
});
```

#### 1.3 Progress Calculator (`src/lib/utils/progress-calculator.ts`)
**기능**: 진행률 계산
```typescript
export interface ProgressInput {
  total: number;
  completed: number;
}

export const calculateProgress = (total: number, completed: number): number => {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
};

export const getProgressColor = (percentage: number): string => {
  if (percentage >= 80) return 'green';
  if (percentage >= 50) return 'yellow';
  return 'red';
};

export const getProgressLabel = (percentage: number): string => {
  if (percentage === 100) return '완료';
  if (percentage >= 80) return '거의 완료';
  if (percentage >= 50) return '진행 중';
  return '시작';
};
```

**Unit Test**:
```typescript
describe('Progress Calculator', () => {
  it('should calculate progress percentage', () => {
    expect(calculateProgress(10, 5)).toBe(50);
    expect(calculateProgress(10, 10)).toBe(100);
    expect(calculateProgress(10, 0)).toBe(0);
  });

  it('should handle zero total', () => {
    expect(calculateProgress(0, 0)).toBe(0);
  });

  it('should get progress color', () => {
    expect(getProgressColor(90)).toBe('green');
    expect(getProgressColor(60)).toBe('yellow');
    expect(getProgressColor(30)).toBe('red');
  });
});
```

---

### 2. Backend Modules

#### 2.1 Grades Schema (`src/features/grades/backend/schema.ts`)
**기능**: 성적 응답 스키마
```typescript
export const AssignmentGradeSchema = z.object({
  assignmentId: z.string().uuid(),
  assignmentTitle: z.string(),
  weight: z.number(),
  dueDate: z.string(),
  submissionStatus: z.enum(['not_submitted', 'submitted', 'late', 'graded', 'resubmission_required']),
  isLate: z.boolean(),
  score: z.number().nullable(),
  feedback: z.string().nullable(),
  submittedAt: z.string().nullable(),
});

export const CourseGradeSchema = z.object({
  courseId: z.string().uuid(),
  courseTitle: z.string(),
  instructorName: z.string(),
  assignments: z.array(AssignmentGradeSchema),
  totalScore: z.number().nullable(),
  progress: z.object({
    submitted: z.number(),
    total: z.number(),
    percentage: z.number(),
  }),
});

export const MyGradesResponseSchema = z.object({
  courses: z.array(CourseGradeSchema),
});

export type AssignmentGrade = z.infer<typeof AssignmentGradeSchema>;
export type CourseGrade = z.infer<typeof CourseGradeSchema>;
export type MyGradesResponse = z.infer<typeof MyGradesResponseSchema>;
```

#### 2.2 Grades Error (`src/features/grades/backend/error.ts`)
**기능**: 성적 에러 코드
```typescript
export const gradesErrorCodes = {
  fetchFailed: 'GRADES_FETCH_FAILED',
  unauthorized: 'GRADES_UNAUTHORIZED',
} as const;

export type GradesServiceError = typeof gradesErrorCodes[keyof typeof gradesErrorCodes];
```

#### 2.3 Grades Service (`src/features/grades/backend/service.ts`)
**기능**: 성적 조회 및 계산 로직
```typescript
export const getMyGrades = async (
  client: SupabaseClient,
  userId: string
): Promise<HandlerResult<MyGradesResponse, GradesServiceError, unknown>> => {
  // 1. 수강 중인 코스 목록 조회
  const { data: enrollments, error: enrollError } = await client
    .from('enrollments')
    .select(`
      course_id,
      courses!inner(id, title, instructor_id, profiles!courses_instructor_id_fkey(name))
    `)
    .eq('user_id', userId);

  if (enrollError) {
    return failure(500, gradesErrorCodes.fetchFailed, enrollError.message);
  }

  // 2. 각 코스별 과제 및 제출물 조회
  const courseGrades: CourseGrade[] = [];

  for (const enrollment of enrollments) {
    const course = enrollment.courses;

    // 과제 목록 조회
    const { data: assignments, error: assignError } = await client
      .from('assignments')
      .select('id, title, weight, due_date, status')
      .eq('course_id', course.id)
      .in('status', ['published', 'closed'])
      .order('due_date', { ascending: true });

    if (assignError) {
      continue; // 에러 발생 시 해당 코스는 스킵
    }

    // 내 제출물 조회
    const assignmentIds = assignments.map(a => a.id);
    const { data: submissions } = await client
      .from('submissions')
      .select('assignment_id, is_late, status, score, feedback, submitted_at')
      .eq('user_id', userId)
      .in('assignment_id', assignmentIds);

    // 과제별 성적 매핑
    const assignmentGrades: AssignmentGrade[] = assignments.map(assignment => {
      const submission = submissions?.find(s => s.assignment_id === assignment.id);

      let submissionStatus: AssignmentGrade['submissionStatus'] = 'not_submitted';
      if (submission) {
        if (submission.status === 'graded') {
          submissionStatus = 'graded';
        } else if (submission.status === 'resubmission_required') {
          submissionStatus = 'resubmission_required';
        } else if (submission.is_late) {
          submissionStatus = 'late';
        } else {
          submissionStatus = 'submitted';
        }
      }

      return {
        assignmentId: assignment.id,
        assignmentTitle: assignment.title,
        weight: assignment.weight,
        dueDate: assignment.due_date,
        submissionStatus,
        isLate: submission?.is_late ?? false,
        score: submission?.score ?? null,
        feedback: submission?.feedback ?? null,
        submittedAt: submission?.submitted_at ?? null,
      };
    });

    // 총점 계산
    const totalScore = calculateTotalScore(
      assignmentGrades.map(ag => ({
        score: ag.score,
        weight: ag.weight,
        status: ag.submissionStatus,
      }))
    );

    // 진행률 계산
    const totalAssignments = assignmentGrades.length;
    const submittedAssignments = assignmentGrades.filter(
      ag => ag.submissionStatus !== 'not_submitted'
    ).length;
    const progressPercentage = calculateProgress(totalAssignments, submittedAssignments);

    courseGrades.push({
      courseId: course.id,
      courseTitle: course.title,
      instructorName: course.profiles.name,
      assignments: assignmentGrades,
      totalScore,
      progress: {
        submitted: submittedAssignments,
        total: totalAssignments,
        percentage: progressPercentage,
      },
    });
  }

  return success({ courses: courseGrades });
};
```

**Unit Test**:
```typescript
describe('Grades Service', () => {
  describe('getMyGrades', () => {
    it('should return grades for all enrolled courses', async () => {
      const result = await getMyGrades(mockClient, learnerId);
      expect(result.ok).toBe(true);
      expect(result.data.courses.length).toBeGreaterThan(0);
    });

    it('should calculate total score correctly', async () => {
      const result = await getMyGrades(mockClient, learnerId);
      const course = result.data.courses[0];
      expect(course.totalScore).toBeDefined();
    });

    it('should calculate progress correctly', async () => {
      const result = await getMyGrades(mockClient, learnerId);
      const course = result.data.courses[0];
      expect(course.progress.percentage).toBeGreaterThanOrEqual(0);
      expect(course.progress.percentage).toBeLessThanOrEqual(100);
    });

    it('should return null total score if no graded assignments', async () => {
      const result = await getMyGrades(mockClient, noGradesLearnerId);
      const course = result.data.courses[0];
      expect(course.totalScore).toBeNull();
    });
  });
});
```

#### 2.4 Grades Route (`src/features/grades/backend/route.ts`)
**기능**: 성적 조회 API 엔드포인트
```typescript
export const registerGradesRoutes = (app: Hono<AppEnv>) => {
  // GET /api/grades/my - 내 성적 조회
  app.get('/grades/my', async (c) => {
    const userId = c.get('userId');
    const userRole = c.get('userRole');

    if (!userId) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    if (userRole !== 'learner') {
      return c.json({ error: { code: 'FORBIDDEN', message: '학습자만 성적을 조회할 수 있습니다' } }, 403);
    }

    const supabase = getSupabase(c);
    const result = await getMyGrades(supabase, userId);

    return respond(c, result);
  });
};
```

---

### 3. Frontend Modules

#### 3.1 Course Grades Card (`src/features/grades/components/course-grades-card.tsx`)
**기능**: 코스별 성적 카드
```typescript
'use client';

interface CourseGradesCardProps {
  courseGrade: CourseGrade;
}

export const CourseGradesCard = ({ courseGrade }: CourseGradesCardProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{courseGrade.courseTitle}</CardTitle>
        <p className="text-sm text-gray-500">강사: {courseGrade.instructorName}</p>
      </CardHeader>

      <CardContent>
        <GradeSummary
          totalScore={courseGrade.totalScore}
          progress={courseGrade.progress}
        />

        <div className="mt-6 space-y-2">
          {courseGrade.assignments.map(assignment => (
            <AssignmentGradeRow key={assignment.assignmentId} grade={assignment} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
```

**QA Sheet**:
- [ ] 코스 제목과 강사 이름이 표시되는가?
- [ ] 총점과 진행률이 올바르게 표시되는가?
- [ ] 과제 목록이 마감일 순으로 표시되는가?

#### 3.2 Grade Summary (`src/features/grades/components/grade-summary.tsx`)
**기능**: 성적 요약
```typescript
'use client';

interface GradeSummaryProps {
  totalScore: number | null;
  progress: {
    submitted: number;
    total: number;
    percentage: number;
  };
}

export const GradeSummary = ({ totalScore, progress }: GradeSummaryProps) => {
  const progressColor = getProgressColor(progress.percentage);
  const progressLabel = getProgressLabel(progress.percentage);

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="p-4 bg-blue-50 rounded">
        <p className="text-sm text-gray-600">총점</p>
        <p className="text-2xl font-bold">
          {totalScore !== null ? `${totalScore}점` : '계산 불가'}
        </p>
        {totalScore === null && (
          <p className="text-xs text-gray-500 mt-1">아직 채점된 과제가 없습니다</p>
        )}
      </div>

      <div className={`p-4 bg-${progressColor}-50 rounded`}>
        <p className="text-sm text-gray-600">진행률</p>
        <p className="text-2xl font-bold">{progress.percentage}%</p>
        <p className="text-xs text-gray-600 mt-1">
          {progress.submitted}/{progress.total} ({progressLabel})
        </p>
      </div>
    </div>
  );
};
```

**QA Sheet**:
- [ ] 총점이 null일 때 "계산 불가" 메시지가 표시되는가?
- [ ] 진행률이 퍼센트와 개수로 표시되는가?
- [ ] 진행률에 따라 색상이 변경되는가?

#### 3.3 Assignment Grade Row (`src/features/grades/components/assignment-grade-row.tsx`)
**기능**: 과제별 성적 행
```typescript
'use client';

interface AssignmentGradeRowProps {
  grade: AssignmentGrade;
}

export const AssignmentGradeRow = ({ grade }: AssignmentGradeRowProps) => {
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const statusConfig = {
    not_submitted: { label: '미제출', color: 'gray' },
    submitted: { label: '제출 완료', color: 'blue' },
    late: { label: '지각 제출', color: 'orange' },
    graded: { label: '채점 완료', color: 'green' },
    resubmission_required: { label: '재제출 요청', color: 'red' },
  };

  const config = statusConfig[grade.submissionStatus];

  return (
    <>
      <div className="flex items-center justify-between p-3 border rounded hover:bg-gray-50">
        <div className="flex-1">
          <p className="font-medium">{grade.assignmentTitle}</p>
          <p className="text-sm text-gray-500">
            비중: {grade.weight}% | 마감: {format(parseISO(grade.dueDate), 'PPP')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant={config.color}>{config.label}</Badge>

          {grade.score !== null && (
            <p className="font-bold text-lg">{grade.score}점</p>
          )}

          {grade.feedback && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setFeedbackOpen(true)}
            >
              피드백 보기
            </Button>
          )}
        </div>
      </div>

      {feedbackOpen && (
        <FeedbackModal
          assignment={grade}
          open={feedbackOpen}
          onClose={() => setFeedbackOpen(false)}
        />
      )}
    </>
  );
};
```

**QA Sheet**:
- [ ] 과제 제목, 비중, 마감일이 표시되는가?
- [ ] 제출 상태에 따라 적절한 뱃지가 표시되는가?
- [ ] 채점 완료 시 점수가 표시되는가?
- [ ] 피드백이 있을 때만 "피드백 보기" 버튼이 표시되는가?
- [ ] 피드백 버튼 클릭 시 모달이 열리는가?

#### 3.4 Feedback Modal (`src/features/grades/components/feedback-modal.tsx`)
**기능**: 피드백 상세 모달
```typescript
'use client';

interface FeedbackModalProps {
  assignment: AssignmentGrade;
  open: boolean;
  onClose: () => void;
}

export const FeedbackModal = ({ assignment, open, onClose }: FeedbackModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{assignment.assignmentTitle} - 피드백</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {assignment.submissionStatus === 'graded' && (
            <div>
              <p className="text-sm text-gray-600">점수</p>
              <p className="text-2xl font-bold">{assignment.score}점</p>
            </div>
          )}

          <div>
            <p className="text-sm text-gray-600 mb-2">피드백</p>
            <div className="p-4 bg-gray-50 rounded whitespace-pre-wrap">
              {assignment.feedback}
            </div>
          </div>

          {assignment.submissionStatus === 'resubmission_required' && (
            <div className="p-4 bg-orange-50 rounded">
              <p className="font-medium text-orange-800">재제출이 요청되었습니다</p>
              <p className="text-sm text-orange-700 mt-1">
                위 피드백을 참고하여 과제를 다시 제출해주세요
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button onClick={onClose}>닫기</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
```

**QA Sheet**:
- [ ] 모달이 정상적으로 열리고 닫히는가?
- [ ] 점수가 표시되는가 (graded 상태)?
- [ ] 피드백 내용이 올바르게 표시되는가?
- [ ] 재제출 요청 시 안내 메시지가 표시되는가?

#### 3.5 useMyGrades Hook (`src/features/grades/hooks/useMyGrades.ts`)
**기능**: 내 성적 조회
```typescript
'use client';

export const useMyGrades = () => {
  return useQuery({
    queryKey: ['my-grades'],
    queryFn: async () => {
      const { data } = await apiClient.get('/api/grades/my');
      return MyGradesResponseSchema.parse(data);
    },
    staleTime: 60 * 1000,
  });
};
```

#### 3.6 Grades Page (`src/app/(protected)/grades/page.tsx`)
**기능**: 성적 페이지
```typescript
'use client';

export default function GradesPage() {
  const { data: grades, isLoading, error } = useMyGrades();

  if (isLoading) {
    return <div>로딩 중...</div>;
  }

  if (error) {
    return <div>성적을 불러오는 중 오류가 발생했습니다</div>;
  }

  if (!grades || grades.courses.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">수강 중인 코스가 없습니다</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">내 성적</h1>

      <div className="space-y-6">
        {grades.courses.map(course => (
          <CourseGradesCard key={course.courseId} courseGrade={course} />
        ))}
      </div>
    </div>
  );
}
```

**QA Sheet**:
- [ ] 로딩 상태가 표시되는가?
- [ ] 에러 발생 시 에러 메시지가 표시되는가?
- [ ] 수강 중인 코스가 없을 때 안내 메시지가 표시되는가?
- [ ] 모든 수강 코스의 성적이 표시되는가?
- [ ] 각 코스 카드가 올바르게 렌더링되는가?
