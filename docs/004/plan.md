# UC-004: 과제 제출 - Implementation Plan

## 개요

### Backend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Submission Route | `src/features/submission/backend/route.ts` | 과제 제출 API 엔드포인트 |
| Submission Service | `src/features/submission/backend/service.ts` | 과제 제출 비즈니스 로직 |
| Submission Schema | `src/features/submission/backend/schema.ts` | 제출 요청/응답 스키마 |
| Submission Error | `src/features/submission/backend/error.ts` | 제출 관련 에러 코드 |

### Frontend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Assignment Detail Page | `src/app/(protected)/assignments/[id]/page.tsx` | 과제 상세 페이지 |
| Submission Form | `src/features/submission/components/submission-form.tsx` | 과제 제출 폼 컴포넌트 |
| Submission Status | `src/features/submission/components/submission-status.tsx` | 제출 상태 표시 컴포넌트 |
| useSubmission Hook | `src/features/submission/hooks/useSubmission.ts` | 과제 제출 mutation hook |
| useMySubmission Hook | `src/features/submission/hooks/useMySubmission.ts` | 내 제출물 조회 hook |

### Shared Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Submission Types | `src/features/submission/types.ts` | 제출물 타입 정의 |
| Date Utils | `src/lib/utils/date.ts` | 날짜 비교 유틸리티 (date-fns) |
| URL Validator | `src/lib/validators/url.ts` | URL 유효성 검증 |
| Deadline Checker | `src/lib/utils/deadline-checker.ts` | 마감일 검증 로직 |

## Diagram

```mermaid
graph TB
    subgraph Frontend
        ADP[Assignment Detail Page]
        SF[Submission Form]
        SS[Submission Status]
        USH[useSubmission Hook]
        UMSH[useMySubmission Hook]

        ADP --> SF
        ADP --> SS
        SF --> USH
        SS --> UMSH
    end

    subgraph Backend
        SR[Submission Route]
        SSV[Submission Service]
        SSC[Submission Schema]
        SE[Submission Error]

        SR --> SSV
        SR --> SSC
        SSV --> SE
    end

    subgraph Shared
        ST[Submission Types]
        DU[Date Utils]
        UV[URL Validator]
        DC[Deadline Checker]
    end

    subgraph Database
        SUBS[submissions]
        ASSIGN[assignments]
        ENROLL[enrollments]
    end

    USH -->|POST /api/submissions| SR
    UMSH -->|GET /api/submissions/my/:assignmentId| SR
    SSV --> SUBS
    SSV --> ASSIGN
    SSV --> ENROLL
    SF --> UV
    SSV --> DC
    DC --> DU
```

## Implementation Plan

### 1. Shared Modules

#### 1.1 Submission Types (`src/features/submission/types.ts`)
**기능**: 제출물 타입 정의
```typescript
export type SubmissionStatus = 'submitted' | 'graded' | 'resubmission_required';

export interface Submission {
  id: string;
  assignmentId: string;
  userId: string;
  contentText: string;
  contentLink: string | null;
  isLate: boolean;
  status: SubmissionStatus;
  score: number | null;
  feedback: string | null;
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionRequest {
  assignmentId: string;
  contentText: string;
  contentLink?: string;
}
```

#### 1.2 URL Validator (`src/lib/validators/url.ts`)
**기능**: URL 형식 검증
```typescript
export const validateUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const urlSchema = z.string().refine(validateUrl, {
  message: '올바른 URL 형식을 입력해주세요',
});

export const optionalUrlSchema = z.string().optional().refine(
  (val) => !val || validateUrl(val),
  { message: '올바른 URL 형식을 입력해주세요' }
);
```

**Unit Test**:
```typescript
describe('validateUrl', () => {
  it('should accept valid URL', () => {
    expect(validateUrl('https://example.com')).toBe(true);
    expect(validateUrl('http://github.com/repo')).toBe(true);
  });

  it('should reject invalid URL', () => {
    expect(validateUrl('not-a-url')).toBe(false);
    expect(validateUrl('ftp://invalid')).toBe(false);
  });
});
```

#### 1.3 Date Utils (`src/lib/utils/date.ts`)
**기능**: 날짜 비교 유틸리티
```typescript
import { isAfter, isBefore, parseISO } from 'date-fns';

export const isBeforeDeadline = (deadline: string, now: Date = new Date()): boolean => {
  return isBefore(now, parseISO(deadline));
};

export const isAfterDeadline = (deadline: string, now: Date = new Date()): boolean => {
  return isAfter(now, parseISO(deadline));
};

export const isPastDeadline = isAfterDeadline;
```

**Unit Test**:
```typescript
describe('Date Utils', () => {
  const futureDate = '2025-12-31T23:59:59Z';
  const pastDate = '2020-01-01T00:00:00Z';

  it('should detect before deadline', () => {
    expect(isBeforeDeadline(futureDate)).toBe(true);
    expect(isBeforeDeadline(pastDate)).toBe(false);
  });

  it('should detect after deadline', () => {
    expect(isAfterDeadline(futureDate)).toBe(false);
    expect(isAfterDeadline(pastDate)).toBe(true);
  });
});
```

#### 1.4 Deadline Checker (`src/lib/utils/deadline-checker.ts`)
**기능**: 마감일 기반 제출 가능 여부 판단
```typescript
import { isPastDeadline } from './date';

export interface DeadlineCheckResult {
  canSubmit: boolean;
  isLate: boolean;
  reason?: string;
}

export const checkDeadline = (
  dueDate: string,
  allowLate: boolean,
  assignmentStatus: string
): DeadlineCheckResult => {
  // 마감된 과제
  if (assignmentStatus === 'closed') {
    return { canSubmit: false, isLate: false, reason: '마감된 과제는 제출할 수 없습니다' };
  }

  const isPast = isPastDeadline(dueDate);

  // 마감일 전
  if (!isPast) {
    return { canSubmit: true, isLate: false };
  }

  // 마감일 후 + 지각 허용
  if (allowLate) {
    return { canSubmit: true, isLate: true };
  }

  // 마감일 후 + 지각 불허
  return { canSubmit: false, isLate: false, reason: '제출 기간이 종료되었습니다' };
};
```

**Unit Test**:
```typescript
describe('checkDeadline', () => {
  const futureDate = '2025-12-31T23:59:59Z';
  const pastDate = '2020-01-01T00:00:00Z';

  it('should allow submission before deadline', () => {
    const result = checkDeadline(futureDate, false, 'published');
    expect(result.canSubmit).toBe(true);
    expect(result.isLate).toBe(false);
  });

  it('should allow late submission if allowed', () => {
    const result = checkDeadline(pastDate, true, 'published');
    expect(result.canSubmit).toBe(true);
    expect(result.isLate).toBe(true);
  });

  it('should reject late submission if not allowed', () => {
    const result = checkDeadline(pastDate, false, 'published');
    expect(result.canSubmit).toBe(false);
    expect(result.reason).toContain('종료');
  });

  it('should reject closed assignment', () => {
    const result = checkDeadline(futureDate, true, 'closed');
    expect(result.canSubmit).toBe(false);
  });
});
```

---

### 2. Backend Modules

#### 2.1 Submission Schema (`src/features/submission/backend/schema.ts`)
**기능**: Zod 스키마 정의
```typescript
export const SubmissionRequestSchema = z.object({
  assignmentId: z.string().uuid(),
  contentText: z.string().min(1, '과제 내용을 입력해주세요'),
  contentLink: optionalUrlSchema,
});

export const SubmissionResponseSchema = z.object({
  id: z.string().uuid(),
  assignmentId: z.string().uuid(),
  userId: z.string().uuid(),
  contentText: z.string(),
  contentLink: z.string().nullable(),
  isLate: z.boolean(),
  status: z.enum(['submitted', 'graded', 'resubmission_required']),
  score: z.number().nullable(),
  feedback: z.string().nullable(),
  submittedAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type SubmissionRequest = z.infer<typeof SubmissionRequestSchema>;
export type SubmissionResponse = z.infer<typeof SubmissionResponseSchema>;
```

#### 2.2 Submission Error (`src/features/submission/backend/error.ts`)
**기능**: 에러 코드 정의
```typescript
export const submissionErrorCodes = {
  notEnrolled: 'SUBMISSION_NOT_ENROLLED',
  assignmentNotFound: 'SUBMISSION_ASSIGNMENT_NOT_FOUND',
  assignmentClosed: 'SUBMISSION_ASSIGNMENT_CLOSED',
  deadlinePassed: 'SUBMISSION_DEADLINE_PASSED',
  resubmitNotAllowed: 'SUBMISSION_RESUBMIT_NOT_ALLOWED',
  submissionFailed: 'SUBMISSION_FAILED',
  fetchFailed: 'SUBMISSION_FETCH_FAILED',
} as const;

export type SubmissionServiceError = typeof submissionErrorCodes[keyof typeof submissionErrorCodes];
```

#### 2.3 Submission Service (`src/features/submission/backend/service.ts`)
**기능**: 과제 제출 비즈니스 로직
```typescript
export const submitAssignment = async (
  client: SupabaseClient,
  userId: string,
  request: SubmissionRequest
): Promise<HandlerResult<SubmissionResponse, SubmissionServiceError, unknown>> => {
  // 1. 과제 정보 조회
  const { data: assignment, error: assignmentError } = await client
    .from('assignments')
    .select('id, course_id, due_date, allow_late, allow_resubmit, status')
    .eq('id', request.assignmentId)
    .eq('status', 'published')
    .maybeSingle();

  if (assignmentError) {
    return failure(500, submissionErrorCodes.submissionFailed, assignmentError.message);
  }

  if (!assignment) {
    return failure(404, submissionErrorCodes.assignmentNotFound, '과제를 찾을 수 없습니다');
  }

  // 2. 수강 등록 확인
  const { data: enrollment } = await client
    .from('enrollments')
    .select('id')
    .eq('user_id', userId)
    .eq('course_id', assignment.course_id)
    .maybeSingle();

  if (!enrollment) {
    return failure(403, submissionErrorCodes.notEnrolled, '수강 중인 코스가 아닙니다');
  }

  // 3. 마감일 검증
  const deadlineCheck = checkDeadline(assignment.due_date, assignment.allow_late, assignment.status);

  if (!deadlineCheck.canSubmit) {
    if (assignment.status === 'closed') {
      return failure(400, submissionErrorCodes.assignmentClosed, deadlineCheck.reason!);
    }
    return failure(400, submissionErrorCodes.deadlinePassed, deadlineCheck.reason!);
  }

  // 4. 기존 제출 확인
  const { data: existing } = await client
    .from('submissions')
    .select('id')
    .eq('assignment_id', request.assignmentId)
    .eq('user_id', userId)
    .maybeSingle();

  // 5. 재제출 검증
  if (existing && !assignment.allow_resubmit) {
    return failure(400, submissionErrorCodes.resubmitNotAllowed, '이미 제출한 과제는 수정할 수 없습니다');
  }

  // 6. 제출 처리
  const submissionData = {
    assignment_id: request.assignmentId,
    user_id: userId,
    content_text: request.contentText,
    content_link: request.contentLink ?? null,
    is_late: deadlineCheck.isLate,
    status: 'submitted' as const,
    submitted_at: new Date().toISOString(),
  };

  if (existing) {
    // 재제출 (UPDATE)
    const { data, error } = await client
      .from('submissions')
      .update({
        ...submissionData,
        score: null, // 재제출 시 점수 초기화
        feedback: null,
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) {
      return failure(500, submissionErrorCodes.submissionFailed, error.message);
    }

    return success(mapSubmissionResponse(data));
  } else {
    // 신규 제출 (INSERT)
    const { data, error } = await client
      .from('submissions')
      .insert(submissionData)
      .select()
      .single();

    if (error) {
      return failure(500, submissionErrorCodes.submissionFailed, error.message);
    }

    return success(mapSubmissionResponse(data));
  }
};

export const getMySubmission = async (
  client: SupabaseClient,
  userId: string,
  assignmentId: string
): Promise<HandlerResult<SubmissionResponse | null, SubmissionServiceError, unknown>> => {
  const { data, error } = await client
    .from('submissions')
    .select('*')
    .eq('assignment_id', assignmentId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return failure(500, submissionErrorCodes.fetchFailed, error.message);
  }

  if (!data) {
    return success(null);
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
describe('Submission Service', () => {
  describe('submitAssignment', () => {
    it('should submit successfully before deadline', async () => {
      const result = await submitAssignment(mockClient, userId, validRequest);
      expect(result.ok).toBe(true);
      expect(result.data.isLate).toBe(false);
    });

    it('should submit as late if allow_late is true', async () => {
      const result = await submitAssignment(mockClient, userId, lateRequest);
      expect(result.ok).toBe(true);
      expect(result.data.isLate).toBe(true);
    });

    it('should reject if deadline passed and allow_late is false', async () => {
      const result = await submitAssignment(mockClient, userId, rejectedRequest);
      expect(result.ok).toBe(false);
      expect(result.error.code).toBe(submissionErrorCodes.deadlinePassed);
    });

    it('should reject resubmit if not allowed', async () => {
      await submitAssignment(mockClient, userId, firstRequest);
      const result = await submitAssignment(mockClient, userId, resubmitRequest);
      expect(result.ok).toBe(false);
      expect(result.error.code).toBe(submissionErrorCodes.resubmitNotAllowed);
    });

    it('should reject if not enrolled', async () => {
      const result = await submitAssignment(mockClient, notEnrolledUserId, validRequest);
      expect(result.ok).toBe(false);
      expect(result.error.code).toBe(submissionErrorCodes.notEnrolled);
    });
  });
});
```

#### 2.4 Submission Route (`src/features/submission/backend/route.ts`)
**기능**: 과제 제출 API 엔드포인트
```typescript
export const registerSubmissionRoutes = (app: Hono<AppEnv>) => {
  // POST /api/submissions - 과제 제출
  app.post('/submissions', async (c) => {
    const userId = c.get('userId');
    if (!userId) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    const body = await c.req.json();
    const parsed = SubmissionRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_SUBMISSION_REQUEST', 'Invalid request data', parsed.error.format())
      );
    }

    const supabase = getSupabase(c);
    const result = await submitAssignment(supabase, userId, parsed.data);

    return respond(c, result);
  });

  // GET /api/submissions/my/:assignmentId - 내 제출물 조회
  app.get('/submissions/my/:assignmentId', async (c) => {
    const userId = c.get('userId');
    if (!userId) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    const assignmentId = c.req.param('assignmentId');
    const supabase = getSupabase(c);
    const result = await getMySubmission(supabase, userId, assignmentId);

    return respond(c, result);
  });
};
```

---

### 3. Frontend Modules

#### 3.1 Submission Form (`src/features/submission/components/submission-form.tsx`)
**기능**: 과제 제출 폼
```typescript
'use client';

interface SubmissionFormProps {
  assignmentId: string;
  existingSubmission?: Submission | null;
  allowResubmit: boolean;
  onSuccess?: () => void;
}

export const SubmissionForm = ({
  assignmentId,
  existingSubmission,
  allowResubmit,
  onSuccess,
}: SubmissionFormProps) => {
  const form = useForm<SubmissionRequest>({
    resolver: zodResolver(SubmissionRequestSchema),
    defaultValues: {
      assignmentId,
      contentText: existingSubmission?.contentText ?? '',
      contentLink: existingSubmission?.contentLink ?? '',
    },
  });

  const submit = useSubmission();

  const onSubmit = (data: SubmissionRequest) => {
    submit.mutate(data, { onSuccess });
  };

  const isResubmit = Boolean(existingSubmission);
  const canSubmit = !isResubmit || allowResubmit;

  if (!canSubmit) {
    return <div className="text-gray-500">이미 제출한 과제는 수정할 수 없습니다</div>;
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="contentText">과제 내용 (필수)</Label>
        <Textarea
          id="contentText"
          {...form.register('contentText')}
          rows={10}
          placeholder="과제 내용을 입력하세요..."
        />
        {form.formState.errors.contentText && (
          <p className="text-sm text-red-500">{form.formState.errors.contentText.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="contentLink">참고 링크 (선택)</Label>
        <Input
          id="contentLink"
          type="url"
          {...form.register('contentLink')}
          placeholder="https://example.com"
        />
        {form.formState.errors.contentLink && (
          <p className="text-sm text-red-500">{form.formState.errors.contentLink.message}</p>
        )}
      </div>

      <Button type="submit" loading={submit.isPending}>
        {isResubmit ? '재제출' : '제출하기'}
      </Button>
    </form>
  );
};
```

**QA Sheet**:
- [ ] 텍스트 영역에 과제 내용을 입력할 수 있는가?
- [ ] 링크 필드에 유효하지 않은 URL 입력 시 에러가 표시되는가?
- [ ] 재제출 불가 시 폼이 비활성화되는가?
- [ ] 제출 버튼 클릭 시 로딩 상태가 표시되는가?
- [ ] 제출 성공 시 onSuccess 콜백이 호출되는가?
- [ ] 기존 제출물이 있으면 폼에 기본값으로 설정되는가?

#### 3.2 Submission Status (`src/features/submission/components/submission-status.tsx`)
**기능**: 제출 상태 표시
```typescript
'use client';

interface SubmissionStatusProps {
  submission: Submission | null;
  assignment: Assignment;
}

export const SubmissionStatus = ({ submission, assignment }: SubmissionStatusProps) => {
  if (!submission) {
    return (
      <div className="p-4 bg-gray-100 rounded">
        <p className="font-medium">미제출</p>
        <p className="text-sm text-gray-600">아직 제출하지 않았습니다</p>
      </div>
    );
  }

  const statusConfig = {
    submitted: { label: '제출 완료', color: 'blue' },
    graded: { label: '채점 완료', color: 'green' },
    resubmission_required: { label: '재제출 요청', color: 'orange' },
  };

  const config = statusConfig[submission.status];

  return (
    <div className="space-y-4">
      <div className={`p-4 bg-${config.color}-50 rounded`}>
        <div className="flex items-center gap-2">
          <Badge variant={config.color}>{config.label}</Badge>
          {submission.isLate && <Badge variant="destructive">지각 제출</Badge>}
        </div>
        <p className="text-sm mt-2">제출 일시: {format(parseISO(submission.submittedAt), 'PPP p')}</p>
      </div>

      {submission.status === 'graded' && (
        <div className="p-4 border rounded">
          <p className="font-medium">점수: {submission.score}점</p>
          <p className="text-sm text-gray-600 mt-2">피드백:</p>
          <p className="mt-1">{submission.feedback}</p>
        </div>
      )}

      {submission.status === 'resubmission_required' && (
        <div className="p-4 bg-orange-50 rounded">
          <p className="font-medium">재제출 요청</p>
          <p className="text-sm mt-2">피드백:</p>
          <p className="mt-1">{submission.feedback}</p>
        </div>
      )}
    </div>
  );
};
```

**QA Sheet**:
- [ ] 미제출 상태가 올바르게 표시되는가?
- [ ] 제출 상태에 따라 적절한 뱃지가 표시되는가?
- [ ] 지각 제출 시 지각 뱃지가 표시되는가?
- [ ] 채점 완료 시 점수와 피드백이 표시되는가?
- [ ] 재제출 요청 시 피드백이 강조되어 표시되는가?

#### 3.3 useSubmission Hook (`src/features/submission/hooks/useSubmission.ts`)
**기능**: 과제 제출 mutation
```typescript
'use client';

export const useSubmission = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: SubmissionRequest) => {
      const { data: response } = await apiClient.post('/api/submissions', data);
      return SubmissionResponseSchema.parse(response);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['submission', data.assignmentId] });
      queryClient.invalidateQueries({ queryKey: ['my-submissions'] });

      const message = data.isLate
        ? '지각 제출되었습니다'
        : '제출되었습니다';

      toast({ title: '제출 완료', description: message });
    },
    onError: (error) => {
      const message = extractApiErrorMessage(error, '제출 중 오류가 발생했습니다');
      toast({ title: '제출 실패', description: message, variant: 'destructive' });
    },
  });
};
```

#### 3.4 useMySubmission Hook (`src/features/submission/hooks/useMySubmission.ts`)
**기능**: 내 제출물 조회
```typescript
'use client';

export const useMySubmission = (assignmentId: string) => {
  return useQuery({
    queryKey: ['submission', assignmentId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/api/submissions/my/${assignmentId}`);
      return data ? SubmissionResponseSchema.parse(data) : null;
    },
    enabled: Boolean(assignmentId),
    staleTime: 30 * 1000,
  });
};
```
