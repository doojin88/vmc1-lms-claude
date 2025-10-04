# UC-005: 과제 채점 & 피드백 - Implementation Plan

## 개요

### Backend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Grading Route | `src/features/grading/backend/route.ts` | 채점 API 엔드포인트 |
| Grading Service | `src/features/grading/backend/service.ts` | 채점 비즈니스 로직 |
| Grading Schema | `src/features/grading/backend/schema.ts` | 채점 요청/응답 스키마 |
| Grading Error | `src/features/grading/backend/error.ts` | 채점 관련 에러 코드 |

### Frontend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Submissions List Page | `src/app/(protected)/instructor/assignments/[id]/submissions/page.tsx` | 제출물 목록 페이지 |
| Submission Detail Modal | `src/features/grading/components/submission-detail-modal.tsx` | 제출물 상세 모달 |
| Grading Form | `src/features/grading/components/grading-form.tsx` | 채점 폼 컴포넌트 |
| Submission List Item | `src/features/grading/components/submission-list-item.tsx` | 제출물 목록 아이템 |
| useSubmissions Hook | `src/features/grading/hooks/useSubmissions.ts` | 제출물 목록 조회 hook |
| useGrading Hook | `src/features/grading/hooks/useGrading.ts` | 채점 mutation hook |
| useResubmitRequest Hook | `src/features/grading/hooks/useResubmitRequest.ts` | 재제출 요청 mutation hook |

### Shared Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Score Validator | `src/lib/validators/score.ts` | 점수 범위 검증 (0~100) |
| Instructor Guard | `src/lib/guards/instructor-guard.ts` | 강사 권한 검증 |

## Diagram

```mermaid
graph TB
    subgraph "Frontend - Instructor"
        SLP[Submissions List Page]
        SLI[Submission List Item]
        SDM[Submission Detail Modal]
        GF[Grading Form]
        USH[useSubmissions Hook]
        UGH[useGrading Hook]
        URH[useResubmitRequest Hook]

        SLP --> SLI
        SLI --> SDM
        SDM --> GF
        SLP --> USH
        GF --> UGH
        GF --> URH
    end

    subgraph Backend
        GR[Grading Route]
        GS[Grading Service]
        GSC[Grading Schema]
        GE[Grading Error]

        GR --> GS
        GR --> GSC
        GS --> GE
    end

    subgraph Shared
        SV[Score Validator]
        IG[Instructor Guard]
    end

    subgraph Database
        SUBS[submissions]
        ASSIGN[assignments]
        COURSES[courses]
        PROFILES[profiles]
    end

    USH -->|GET /api/grading/assignments/:id/submissions| GR
    UGH -->|PUT /api/grading/submissions/:id/grade| GR
    URH -->|PUT /api/grading/submissions/:id/request-resubmit| GR

    GS --> SUBS
    GS --> ASSIGN
    GS --> COURSES
    GF --> SV
    GS --> IG
```

## Implementation Plan

### 1. Shared Modules

#### 1.1 Score Validator (`src/lib/validators/score.ts`)
**기능**: 점수 범위 검증
```typescript
export const validateScore = (score: number): boolean => {
  return score >= 0 && score <= 100;
};

export const scoreSchema = z.number()
  .min(0, '점수는 0 이상이어야 합니다')
  .max(100, '점수는 100 이하여야 합니다');
```

**Unit Test**:
```typescript
describe('validateScore', () => {
  it('should accept valid score', () => {
    expect(validateScore(0)).toBe(true);
    expect(validateScore(50)).toBe(true);
    expect(validateScore(100)).toBe(true);
  });

  it('should reject invalid score', () => {
    expect(validateScore(-1)).toBe(false);
    expect(validateScore(101)).toBe(false);
  });
});
```

#### 1.2 Instructor Guard (`src/lib/guards/instructor-guard.ts`)
**기능**: 강사 권한 및 코스 소유권 검증
```typescript
export const checkCourseOwnership = async (
  client: SupabaseClient,
  userId: string,
  courseId: string
): Promise<boolean> => {
  const { data } = await client
    .from('courses')
    .select('id')
    .eq('id', courseId)
    .eq('instructor_id', userId)
    .maybeSingle();

  return Boolean(data);
};

export const requireCourseOwnership = async (
  client: SupabaseClient,
  userId: string,
  courseId: string
): Promise<void> => {
  const isOwner = await checkCourseOwnership(client, userId, courseId);

  if (!isOwner) {
    throw new Error('권한이 없습니다');
  }
};
```

**Unit Test**:
```typescript
describe('Instructor Guard', () => {
  it('should allow course owner', async () => {
    const isOwner = await checkCourseOwnership(mockClient, ownerId, courseId);
    expect(isOwner).toBe(true);
  });

  it('should reject non-owner', async () => {
    const isOwner = await checkCourseOwnership(mockClient, otherId, courseId);
    expect(isOwner).toBe(false);
  });
});
```

---

### 2. Backend Modules

#### 2.1 Grading Schema (`src/features/grading/backend/schema.ts`)
**기능**: 채점 스키마 정의
```typescript
export const GradeSubmissionRequestSchema = z.object({
  score: scoreSchema,
  feedback: z.string().min(1, '피드백을 입력해주세요'),
});

export const ResubmitRequestSchema = z.object({
  feedback: z.string().min(1, '피드백을 입력해주세요'),
});

export const SubmissionWithStudentSchema = z.object({
  id: z.string().uuid(),
  assignmentId: z.string().uuid(),
  userId: z.string().uuid(),
  userName: z.string(),
  contentText: z.string(),
  contentLink: z.string().nullable(),
  isLate: z.boolean(),
  status: z.enum(['submitted', 'graded', 'resubmission_required']),
  score: z.number().nullable(),
  feedback: z.string().nullable(),
  submittedAt: z.string(),
});

export type GradeSubmissionRequest = z.infer<typeof GradeSubmissionRequestSchema>;
export type ResubmitRequest = z.infer<typeof ResubmitRequestSchema>;
export type SubmissionWithStudent = z.infer<typeof SubmissionWithStudentSchema>;
```

#### 2.2 Grading Error (`src/features/grading/backend/error.ts`)
**기능**: 채점 에러 코드
```typescript
export const gradingErrorCodes = {
  unauthorized: 'GRADING_UNAUTHORIZED',
  submissionNotFound: 'GRADING_SUBMISSION_NOT_FOUND',
  gradingFailed: 'GRADING_FAILED',
  fetchFailed: 'GRADING_FETCH_FAILED',
} as const;

export type GradingServiceError = typeof gradingErrorCodes[keyof typeof gradingErrorCodes];
```

#### 2.3 Grading Service (`src/features/grading/backend/service.ts`)
**기능**: 채점 비즈니스 로직
```typescript
export const getAssignmentSubmissions = async (
  client: SupabaseClient,
  instructorId: string,
  assignmentId: string
): Promise<HandlerResult<SubmissionWithStudent[], GradingServiceError, unknown>> => {
  // 1. 과제 정보 및 강사 권한 확인
  const { data: assignment, error: assignmentError } = await client
    .from('assignments')
    .select('id, course_id, courses!inner(instructor_id)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (assignmentError || !assignment) {
    return failure(404, gradingErrorCodes.submissionNotFound, '과제를 찾을 수 없습니다');
  }

  if (assignment.courses.instructor_id !== instructorId) {
    return failure(403, gradingErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 2. 제출물 목록 조회 (학습자 정보 포함)
  const { data, error } = await client
    .from('submissions')
    .select(`
      id,
      assignment_id,
      user_id,
      content_text,
      content_link,
      is_late,
      status,
      score,
      feedback,
      submitted_at,
      profiles!inner(name)
    `)
    .eq('assignment_id', assignmentId)
    .order('submitted_at', { ascending: true });

  if (error) {
    return failure(500, gradingErrorCodes.fetchFailed, error.message);
  }

  const mapped = data.map(row => ({
    id: row.id,
    assignmentId: row.assignment_id,
    userId: row.user_id,
    userName: row.profiles.name,
    contentText: row.content_text,
    contentLink: row.content_link,
    isLate: row.is_late,
    status: row.status,
    score: row.score,
    feedback: row.feedback,
    submittedAt: row.submitted_at,
  }));

  return success(mapped);
};

export const gradeSubmission = async (
  client: SupabaseClient,
  instructorId: string,
  submissionId: string,
  request: GradeSubmissionRequest
): Promise<HandlerResult<SubmissionResponse, GradingServiceError, unknown>> => {
  // 1. 제출물 및 권한 확인
  const { data: submission, error: submissionError } = await client
    .from('submissions')
    .select(`
      id,
      assignment_id,
      assignments!inner(course_id, courses!inner(instructor_id))
    `)
    .eq('id', submissionId)
    .maybeSingle();

  if (submissionError || !submission) {
    return failure(404, gradingErrorCodes.submissionNotFound, '제출물을 찾을 수 없습니다');
  }

  if (submission.assignments.courses.instructor_id !== instructorId) {
    return failure(403, gradingErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 2. 채점 정보 업데이트
  const { data, error } = await client
    .from('submissions')
    .update({
      score: request.score,
      feedback: request.feedback,
      status: 'graded',
      updated_at: new Date().toISOString(),
    })
    .eq('id', submissionId)
    .select()
    .single();

  if (error) {
    return failure(500, gradingErrorCodes.gradingFailed, error.message);
  }

  return success(mapSubmissionResponse(data));
};

export const requestResubmit = async (
  client: SupabaseClient,
  instructorId: string,
  submissionId: string,
  request: ResubmitRequest
): Promise<HandlerResult<SubmissionResponse, GradingServiceError, unknown>> => {
  // 1. 제출물 및 권한 확인 (gradeSubmission과 동일)
  const { data: submission, error: submissionError } = await client
    .from('submissions')
    .select(`
      id,
      assignment_id,
      assignments!inner(course_id, courses!inner(instructor_id))
    `)
    .eq('id', submissionId)
    .maybeSingle();

  if (submissionError || !submission) {
    return failure(404, gradingErrorCodes.submissionNotFound, '제출물을 찾을 수 없습니다');
  }

  if (submission.assignments.courses.instructor_id !== instructorId) {
    return failure(403, gradingErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 2. 재제출 요청 상태로 변경
  const { data, error } = await client
    .from('submissions')
    .update({
      feedback: request.feedback,
      status: 'resubmission_required',
      score: null, // 재제출 요청 시 점수 초기화
      updated_at: new Date().toISOString(),
    })
    .eq('id', submissionId)
    .select()
    .single();

  if (error) {
    return failure(500, gradingErrorCodes.gradingFailed, error.message);
  }

  return success(mapSubmissionResponse(data));
};

const mapSubmissionResponse = (data: any): SubmissionResponse => ({
  id: data.id,
  assignmentId: data.assignment_id,
  userId: data.user_id,
  contentText: data.content_text,
  contentLink: data.content_link,
  isLate: data.is_late,
  status: data.status,
  score: data.score,
  feedback: data.feedback,
  submittedAt: data.submitted_at,
  createdAt: data.created_at,
  updatedAt: data.updated_at,
});
```

**Unit Test**:
```typescript
describe('Grading Service', () => {
  describe('getAssignmentSubmissions', () => {
    it('should return submissions for instructor', async () => {
      const result = await getAssignmentSubmissions(mockClient, instructorId, assignmentId);
      expect(result.ok).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);
    });

    it('should reject non-instructor', async () => {
      const result = await getAssignmentSubmissions(mockClient, otherId, assignmentId);
      expect(result.ok).toBe(false);
      expect(result.error.code).toBe(gradingErrorCodes.unauthorized);
    });
  });

  describe('gradeSubmission', () => {
    it('should grade submission successfully', async () => {
      const result = await gradeSubmission(mockClient, instructorId, submissionId, {
        score: 85,
        feedback: 'Good work',
      });
      expect(result.ok).toBe(true);
      expect(result.data.status).toBe('graded');
      expect(result.data.score).toBe(85);
    });

    it('should reject invalid score', async () => {
      const result = await gradeSubmission(mockClient, instructorId, submissionId, {
        score: 150,
        feedback: 'test',
      });
      expect(result.ok).toBe(false);
    });
  });

  describe('requestResubmit', () => {
    it('should request resubmit successfully', async () => {
      const result = await requestResubmit(mockClient, instructorId, submissionId, {
        feedback: 'Please improve',
      });
      expect(result.ok).toBe(true);
      expect(result.data.status).toBe('resubmission_required');
      expect(result.data.score).toBeNull();
    });
  });
});
```

#### 2.4 Grading Route (`src/features/grading/backend/route.ts`)
**기능**: 채점 API 엔드포인트
```typescript
export const registerGradingRoutes = (app: Hono<AppEnv>) => {
  // GET /api/grading/assignments/:id/submissions - 제출물 목록
  app.get('/grading/assignments/:assignmentId/submissions', async (c) => {
    const userId = c.get('userId');
    const userRole = c.get('userRole');

    if (!userId || userRole !== 'instructor') {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } }, 403);
    }

    const assignmentId = c.req.param('assignmentId');
    const supabase = getSupabase(c);
    const result = await getAssignmentSubmissions(supabase, userId, assignmentId);

    return respond(c, result);
  });

  // PUT /api/grading/submissions/:id/grade - 채점
  app.put('/grading/submissions/:submissionId/grade', async (c) => {
    const userId = c.get('userId');
    const userRole = c.get('userRole');

    if (!userId || userRole !== 'instructor') {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } }, 403);
    }

    const submissionId = c.req.param('submissionId');
    const body = await c.req.json();
    const parsed = GradeSubmissionRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_GRADING_REQUEST', 'Invalid request data', parsed.error.format())
      );
    }

    const supabase = getSupabase(c);
    const result = await gradeSubmission(supabase, userId, submissionId, parsed.data);

    return respond(c, result);
  });

  // PUT /api/grading/submissions/:id/request-resubmit - 재제출 요청
  app.put('/grading/submissions/:submissionId/request-resubmit', async (c) => {
    const userId = c.get('userId');
    const userRole = c.get('userRole');

    if (!userId || userRole !== 'instructor') {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } }, 403);
    }

    const submissionId = c.req.param('submissionId');
    const body = await c.req.json();
    const parsed = ResubmitRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_RESUBMIT_REQUEST', 'Invalid request data', parsed.error.format())
      );
    }

    const supabase = getSupabase(c);
    const result = await requestResubmit(supabase, userId, submissionId, parsed.data);

    return respond(c, result);
  });
};
```

---

### 3. Frontend Modules

#### 3.1 Grading Form (`src/features/grading/components/grading-form.tsx`)
**기능**: 채점 폼
```typescript
'use client';

interface GradingFormProps {
  submission: SubmissionWithStudent;
  onSuccess?: () => void;
}

export const GradingForm = ({ submission, onSuccess }: GradingFormProps) => {
  const [mode, setMode] = useState<'grade' | 'resubmit'>('grade');

  const gradeForm = useForm<GradeSubmissionRequest>({
    resolver: zodResolver(GradeSubmissionRequestSchema),
    defaultValues: {
      score: submission.score ?? 0,
      feedback: submission.feedback ?? '',
    },
  });

  const resubmitForm = useForm<ResubmitRequest>({
    resolver: zodResolver(ResubmitRequestSchema),
    defaultValues: {
      feedback: '',
    },
  });

  const grade = useGrading();
  const resubmit = useResubmitRequest();

  const handleGrade = (data: GradeSubmissionRequest) => {
    grade.mutate({ submissionId: submission.id, ...data }, { onSuccess });
  };

  const handleResubmit = (data: ResubmitRequest) => {
    resubmit.mutate({ submissionId: submission.id, ...data }, { onSuccess });
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button
          variant={mode === 'grade' ? 'default' : 'outline'}
          onClick={() => setMode('grade')}
        >
          채점 완료
        </Button>
        <Button
          variant={mode === 'resubmit' ? 'default' : 'outline'}
          onClick={() => setMode('resubmit')}
        >
          재제출 요청
        </Button>
      </div>

      {mode === 'grade' ? (
        <form onSubmit={gradeForm.handleSubmit(handleGrade)} className="space-y-4">
          <div>
            <Label htmlFor="score">점수 (0~100)</Label>
            <Input
              id="score"
              type="number"
              min={0}
              max={100}
              {...gradeForm.register('score', { valueAsNumber: true })}
            />
            {gradeForm.formState.errors.score && (
              <p className="text-sm text-red-500">{gradeForm.formState.errors.score.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="feedback">피드백 (필수)</Label>
            <Textarea
              id="feedback"
              rows={5}
              {...gradeForm.register('feedback')}
              placeholder="피드백을 입력하세요..."
            />
            {gradeForm.formState.errors.feedback && (
              <p className="text-sm text-red-500">{gradeForm.formState.errors.feedback.message}</p>
            )}
          </div>

          <Button type="submit" loading={grade.isPending}>
            채점 완료
          </Button>
        </form>
      ) : (
        <form onSubmit={resubmitForm.handleSubmit(handleResubmit)} className="space-y-4">
          <div>
            <Label htmlFor="resubmitFeedback">재제출 요청 사유 (필수)</Label>
            <Textarea
              id="resubmitFeedback"
              rows={5}
              {...resubmitForm.register('feedback')}
              placeholder="재제출이 필요한 이유를 설명하세요..."
            />
            {resubmitForm.formState.errors.feedback && (
              <p className="text-sm text-red-500">{resubmitForm.formState.errors.feedback.message}</p>
            )}
          </div>

          <Button type="submit" loading={resubmit.isPending} variant="outline">
            재제출 요청
          </Button>
        </form>
      )}
    </div>
  );
};
```

**QA Sheet**:
- [ ] 채점 모드와 재제출 모드 전환이 가능한가?
- [ ] 점수 입력 시 0~100 범위 검증이 동작하는가?
- [ ] 피드백 필수 입력이 검증되는가?
- [ ] 제출 버튼 클릭 시 로딩 상태가 표시되는가?
- [ ] 성공 시 onSuccess 콜백이 호출되는가?
- [ ] 기존 점수와 피드백이 폼에 기본값으로 설정되는가?

#### 3.2 useSubmissions Hook (`src/features/grading/hooks/useSubmissions.ts`)
**기능**: 제출물 목록 조회
```typescript
'use client';

export const useSubmissions = (assignmentId: string) => {
  return useQuery({
    queryKey: ['submissions', assignmentId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/api/grading/assignments/${assignmentId}/submissions`);
      return z.array(SubmissionWithStudentSchema).parse(data);
    },
    enabled: Boolean(assignmentId),
    staleTime: 30 * 1000,
  });
};
```

#### 3.3 useGrading Hook (`src/features/grading/hooks/useGrading.ts`)
**기능**: 채점 mutation
```typescript
'use client';

export const useGrading = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ submissionId, ...data }: GradeSubmissionRequest & { submissionId: string }) => {
      const { data: response } = await apiClient.put(
        `/api/grading/submissions/${submissionId}/grade`,
        data
      );
      return SubmissionResponseSchema.parse(response);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['submissions', data.assignmentId] });
      toast({ title: '채점 완료', description: '채점이 완료되었습니다' });
    },
    onError: (error) => {
      const message = extractApiErrorMessage(error, '채점 중 오류가 발생했습니다');
      toast({ title: '채점 실패', description: message, variant: 'destructive' });
    },
  });
};
```

#### 3.4 useResubmitRequest Hook (`src/features/grading/hooks/useResubmitRequest.ts`)
**기능**: 재제출 요청 mutation
```typescript
'use client';

export const useResubmitRequest = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ submissionId, ...data }: ResubmitRequest & { submissionId: string }) => {
      const { data: response } = await apiClient.put(
        `/api/grading/submissions/${submissionId}/request-resubmit`,
        data
      );
      return SubmissionResponseSchema.parse(response);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['submissions', data.assignmentId] });
      toast({ title: '재제출 요청', description: '재제출 요청이 완료되었습니다' });
    },
    onError: (error) => {
      const message = extractApiErrorMessage(error, '재제출 요청 중 오류가 발생했습니다');
      toast({ title: '요청 실패', description: message, variant: 'destructive' });
    },
  });
};
```
