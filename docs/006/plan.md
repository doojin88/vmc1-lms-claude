# UC-006: Assignment 게시/마감 - Implementation Plan

## 개요

### Backend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Assignment Route | `src/features/assignment/backend/route.ts` | 과제 CRUD API 엔드포인트 |
| Assignment Service | `src/features/assignment/backend/service.ts` | 과제 생성/수정/마감 로직 |
| Assignment Schema | `src/features/assignment/backend/schema.ts` | 과제 요청/응답 스키마 |
| Assignment Error | `src/features/assignment/backend/error.ts` | 과제 관련 에러 코드 |
| Batch Job | `src/features/assignment/backend/cron/auto-close.ts` | 자동 마감 배치 작업 (선택) |

### Frontend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Assignments Page | `src/app/(protected)/instructor/courses/[id]/assignments/page.tsx` | 과제 목록 페이지 |
| Assignment Form | `src/features/assignment/components/assignment-form.tsx` | 과제 생성/수정 폼 |
| Assignment Card | `src/features/assignment/components/assignment-card.tsx` | 과제 카드 컴포넌트 |
| Assignment Status Badge | `src/features/assignment/components/assignment-status-badge.tsx` | 상태 뱃지 컴포넌트 |
| useAssignments Hook | `src/features/assignment/hooks/useAssignments.ts` | 과제 목록 조회 hook |
| useCreateAssignment Hook | `src/features/assignment/hooks/useCreateAssignment.ts` | 과제 생성 mutation hook |
| useUpdateAssignment Hook | `src/features/assignment/hooks/useUpdateAssignment.ts` | 과제 수정 mutation hook |
| useCloseAssignment Hook | `src/features/assignment/hooks/useCloseAssignment.ts` | 과제 마감 mutation hook |

### Shared Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Assignment Types | `src/features/assignment/types.ts` | 과제 타입 정의 |
| Assignment Constants | `src/features/assignment/constants.ts` | 과제 상태 상수 |
| Weight Validator | `src/lib/validators/weight.ts` | 점수 비중 검증 |

## Diagram

```mermaid
graph TB
    subgraph "Frontend - Instructor"
        AP[Assignments Page]
        AF[Assignment Form]
        AC[Assignment Card]
        ASB[Assignment Status Badge]
        UAH[useAssignments Hook]
        UCAH[useCreateAssignment Hook]
        UUAH[useUpdateAssignment Hook]
        UCLH[useCloseAssignment Hook]

        AP --> AC
        AP --> AF
        AC --> ASB
        AP --> UAH
        AF --> UCAH
        AF --> UUAH
        AC --> UCLH
    end

    subgraph Backend
        AR[Assignment Route]
        AS[Assignment Service]
        ASC[Assignment Schema]
        AE[Assignment Error]
        CRON[Auto Close Cron]

        AR --> AS
        AR --> ASC
        AS --> AE
        CRON --> AS
    end

    subgraph Shared
        AT[Assignment Types]
        AC_CONST[Assignment Constants]
        WV[Weight Validator]
    end

    subgraph Database
        ASSIGN[assignments]
        COURSES[courses]
    end

    UAH -->|GET /api/assignments?courseId=:id| AR
    UCAH -->|POST /api/assignments| AR
    UUAH -->|PUT /api/assignments/:id| AR
    UCLH -->|PUT /api/assignments/:id/close| AR

    AS --> ASSIGN
    AS --> COURSES
    AF --> WV
    CRON -.->|Scheduled| ASSIGN
```

## Implementation Plan

### 1. Shared Modules

#### 1.1 Assignment Types (`src/features/assignment/types.ts`)
**기능**: 과제 타입 정의
```typescript
export type AssignmentStatus = 'draft' | 'published' | 'closed';

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  dueDate: string;
  weight: number;
  allowLate: boolean;
  allowResubmit: boolean;
  status: AssignmentStatus;
  submissionCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AssignmentCreateRequest {
  courseId: string;
  title: string;
  description?: string;
  dueDate: string;
  weight: number;
  allowLate: boolean;
  allowResubmit: boolean;
  status?: 'draft' | 'published';
}

export interface AssignmentUpdateRequest {
  title?: string;
  description?: string;
  dueDate?: string;
  weight?: number;
  allowLate?: boolean;
  allowResubmit?: boolean;
}
```

#### 1.2 Assignment Constants (`src/features/assignment/constants.ts`)
**기능**: 과제 상태 상수
```typescript
export const ASSIGNMENT_STATUSES: { value: AssignmentStatus; label: string }[] = [
  { value: 'draft', label: '임시저장' },
  { value: 'published', label: '게시됨' },
  { value: 'closed', label: '마감됨' },
];

export const ASSIGNMENT_STATUS_COLORS = {
  draft: 'gray',
  published: 'blue',
  closed: 'red',
} as const;
```

#### 1.3 Weight Validator (`src/lib/validators/weight.ts`)
**기능**: 점수 비중 검증
```typescript
export const validateWeight = (weight: number): boolean => {
  return weight >= 0 && weight <= 100;
};

export const weightSchema = z.number()
  .min(0, '점수 비중은 0 이상이어야 합니다')
  .max(100, '점수 비중은 100 이하여야 합니다');
```

**Unit Test**:
```typescript
describe('validateWeight', () => {
  it('should accept valid weight', () => {
    expect(validateWeight(0)).toBe(true);
    expect(validateWeight(25)).toBe(true);
    expect(validateWeight(100)).toBe(true);
  });

  it('should reject invalid weight', () => {
    expect(validateWeight(-1)).toBe(false);
    expect(validateWeight(101)).toBe(false);
  });
});
```

---

### 2. Backend Modules

#### 2.1 Assignment Schema (`src/features/assignment/backend/schema.ts`)
**기능**: 과제 스키마 정의
```typescript
export const AssignmentCreateRequestSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().min(1, '제목을 입력해주세요'),
  description: z.string().optional(),
  dueDate: z.string().datetime(),
  weight: weightSchema,
  allowLate: z.boolean().default(false),
  allowResubmit: z.boolean().default(false),
  status: z.enum(['draft', 'published']).optional().default('draft'),
}).refine(
  (data) => new Date(data.dueDate) > new Date(),
  { message: '마감일은 현재 시각 이후로 설정해주세요', path: ['dueDate'] }
);

export const AssignmentUpdateRequestSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  weight: weightSchema.optional(),
  allowLate: z.boolean().optional(),
  allowResubmit: z.boolean().optional(),
});

export const AssignmentQuerySchema = z.object({
  courseId: z.string().uuid(),
});

export const AssignmentResponseSchema = z.object({
  id: z.string().uuid(),
  courseId: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  dueDate: z.string(),
  weight: z.number(),
  allowLate: z.boolean(),
  allowResubmit: z.boolean(),
  status: z.enum(['draft', 'published', 'closed']),
  submissionCount: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type AssignmentCreateRequest = z.infer<typeof AssignmentCreateRequestSchema>;
export type AssignmentUpdateRequest = z.infer<typeof AssignmentUpdateRequestSchema>;
export type AssignmentResponse = z.infer<typeof AssignmentResponseSchema>;
```

#### 2.2 Assignment Error (`src/features/assignment/backend/error.ts`)
**기능**: 과제 에러 코드
```typescript
export const assignmentErrorCodes = {
  unauthorized: 'ASSIGNMENT_UNAUTHORIZED',
  notFound: 'ASSIGNMENT_NOT_FOUND',
  createFailed: 'ASSIGNMENT_CREATE_FAILED',
  updateFailed: 'ASSIGNMENT_UPDATE_FAILED',
  closeFailed: 'ASSIGNMENT_CLOSE_FAILED',
  cannotDelete: 'ASSIGNMENT_CANNOT_DELETE',
  invalidDueDate: 'ASSIGNMENT_INVALID_DUE_DATE',
} as const;

export type AssignmentServiceError = typeof assignmentErrorCodes[keyof typeof assignmentErrorCodes];
```

#### 2.3 Assignment Service (`src/features/assignment/backend/service.ts`)
**기능**: 과제 비즈니스 로직
```typescript
export const getCourseAssignments = async (
  client: SupabaseClient,
  instructorId: string,
  courseId: string
): Promise<HandlerResult<AssignmentResponse[], AssignmentServiceError, unknown>> => {
  // 1. 코스 소유권 확인
  const { data: course } = await client
    .from('courses')
    .select('id')
    .eq('id', courseId)
    .eq('instructor_id', instructorId)
    .maybeSingle();

  if (!course) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 2. 과제 목록 조회 (제출물 수 포함)
  const { data, error } = await client
    .from('assignments')
    .select(`
      id,
      course_id,
      title,
      description,
      due_date,
      weight,
      allow_late,
      allow_resubmit,
      status,
      created_at,
      updated_at,
      submissions(count)
    `)
    .eq('course_id', courseId)
    .order('created_at', { ascending: false });

  if (error) {
    return failure(500, assignmentErrorCodes.notFound, error.message);
  }

  const mapped = data.map(row => mapAssignmentResponse(row));
  return success(mapped);
};

export const createAssignment = async (
  client: SupabaseClient,
  instructorId: string,
  request: AssignmentCreateRequest
): Promise<HandlerResult<AssignmentResponse, AssignmentServiceError, unknown>> => {
  // 1. 코스 소유권 확인
  const isOwner = await checkCourseOwnership(client, instructorId, request.courseId);
  if (!isOwner) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 2. 과제 생성
  const { data, error } = await client
    .from('assignments')
    .insert({
      course_id: request.courseId,
      title: request.title,
      description: request.description ?? null,
      due_date: request.dueDate,
      weight: request.weight,
      allow_late: request.allowLate,
      allow_resubmit: request.allowResubmit,
      status: request.status ?? 'draft',
    })
    .select()
    .single();

  if (error) {
    return failure(500, assignmentErrorCodes.createFailed, error.message);
  }

  return success(mapAssignmentResponse(data));
};

export const updateAssignment = async (
  client: SupabaseClient,
  instructorId: string,
  assignmentId: string,
  request: AssignmentUpdateRequest
): Promise<HandlerResult<AssignmentResponse, AssignmentServiceError, unknown>> => {
  // 1. 과제 및 권한 확인
  const { data: assignment } = await client
    .from('assignments')
    .select('id, course_id, status, courses!inner(instructor_id)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (!assignment || assignment.courses.instructor_id !== instructorId) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 2. published/closed 상태에서는 제한적 수정만 가능
  if (assignment.status === 'published' || assignment.status === 'closed') {
    const restrictedFields = ['title', 'dueDate', 'weight'];
    const hasRestrictedUpdate = restrictedFields.some(field =>
      request[field as keyof AssignmentUpdateRequest] !== undefined
    );

    if (hasRestrictedUpdate) {
      return failure(
        400,
        assignmentErrorCodes.updateFailed,
        '게시되거나 마감된 과제는 제목, 마감일, 비중을 수정할 수 없습니다'
      );
    }
  }

  // 3. 업데이트
  const { data, error } = await client
    .from('assignments')
    .update({
      ...(request.title && { title: request.title }),
      ...(request.description !== undefined && { description: request.description }),
      ...(request.dueDate && { due_date: request.dueDate }),
      ...(request.weight !== undefined && { weight: request.weight }),
      ...(request.allowLate !== undefined && { allow_late: request.allowLate }),
      ...(request.allowResubmit !== undefined && { allow_resubmit: request.allowResubmit }),
      updated_at: new Date().toISOString(),
    })
    .eq('id', assignmentId)
    .select()
    .single();

  if (error) {
    return failure(500, assignmentErrorCodes.updateFailed, error.message);
  }

  return success(mapAssignmentResponse(data));
};

export const publishAssignment = async (
  client: SupabaseClient,
  instructorId: string,
  assignmentId: string
): Promise<HandlerResult<AssignmentResponse, AssignmentServiceError, unknown>> => {
  const { data: assignment } = await client
    .from('assignments')
    .select('id, status, courses!inner(instructor_id)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (!assignment || assignment.courses.instructor_id !== instructorId) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  if (assignment.status !== 'draft') {
    return failure(400, assignmentErrorCodes.updateFailed, 'draft 상태 과제만 게시할 수 있습니다');
  }

  const { data, error } = await client
    .from('assignments')
    .update({ status: 'published', updated_at: new Date().toISOString() })
    .eq('id', assignmentId)
    .select()
    .single();

  if (error) {
    return failure(500, assignmentErrorCodes.updateFailed, error.message);
  }

  return success(mapAssignmentResponse(data));
};

export const closeAssignment = async (
  client: SupabaseClient,
  instructorId: string,
  assignmentId: string
): Promise<HandlerResult<AssignmentResponse, AssignmentServiceError, unknown>> => {
  const { data: assignment } = await client
    .from('assignments')
    .select('id, status, courses!inner(instructor_id)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (!assignment || assignment.courses.instructor_id !== instructorId) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  const { data, error } = await client
    .from('assignments')
    .update({ status: 'closed', updated_at: new Date().toISOString() })
    .eq('id', assignmentId)
    .select()
    .single();

  if (error) {
    return failure(500, assignmentErrorCodes.closeFailed, error.message);
  }

  return success(mapAssignmentResponse(data));
};

// 자동 마감 (배치 작업용)
export const autoCloseAssignments = async (
  client: SupabaseClient
): Promise<void> => {
  const now = new Date().toISOString();

  await client
    .from('assignments')
    .update({ status: 'closed' })
    .eq('status', 'published')
    .lte('due_date', now);
};

const mapAssignmentResponse = (data: any): AssignmentResponse => ({
  id: data.id,
  courseId: data.course_id,
  title: data.title,
  description: data.description,
  dueDate: data.due_date,
  weight: data.weight,
  allowLate: data.allow_late,
  allowResubmit: data.allow_resubmit,
  status: data.status,
  submissionCount: data.submissions?.[0]?.count ?? 0,
  createdAt: data.created_at,
  updatedAt: data.updated_at,
});
```

**Unit Test**:
```typescript
describe('Assignment Service', () => {
  describe('createAssignment', () => {
    it('should create assignment successfully', async () => {
      const result = await createAssignment(mockClient, instructorId, validRequest);
      expect(result.ok).toBe(true);
      expect(result.data.title).toBe(validRequest.title);
    });

    it('should reject non-owner', async () => {
      const result = await createAssignment(mockClient, otherId, validRequest);
      expect(result.ok).toBe(false);
      expect(result.error.code).toBe(assignmentErrorCodes.unauthorized);
    });

    it('should reject past due date', async () => {
      const pastRequest = { ...validRequest, dueDate: '2020-01-01T00:00:00Z' };
      const result = await createAssignment(mockClient, instructorId, pastRequest);
      expect(result.ok).toBe(false);
    });
  });

  describe('updateAssignment', () => {
    it('should update draft assignment', async () => {
      const result = await updateAssignment(mockClient, instructorId, draftId, updateRequest);
      expect(result.ok).toBe(true);
    });

    it('should reject title update on published assignment', async () => {
      const result = await updateAssignment(mockClient, instructorId, publishedId, { title: 'New' });
      expect(result.ok).toBe(false);
    });
  });

  describe('closeAssignment', () => {
    it('should close assignment successfully', async () => {
      const result = await closeAssignment(mockClient, instructorId, assignmentId);
      expect(result.ok).toBe(true);
      expect(result.data.status).toBe('closed');
    });
  });
});
```

#### 2.4 Assignment Route (`src/features/assignment/backend/route.ts`)
**기능**: 과제 API 엔드포인트
```typescript
export const registerAssignmentRoutes = (app: Hono<AppEnv>) => {
  // GET /api/assignments?courseId=:id - 과제 목록
  app.get('/assignments', async (c) => {
    const userId = c.get('userId');
    const userRole = c.get('userRole');

    if (!userId || userRole !== 'instructor') {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } }, 403);
    }

    const query = c.req.query();
    const parsed = AssignmentQuerySchema.safeParse(query);

    if (!parsed.success) {
      return respond(c, failure(400, 'INVALID_QUERY', 'Invalid query', parsed.error.format()));
    }

    const supabase = getSupabase(c);
    const result = await getCourseAssignments(supabase, userId, parsed.data.courseId);

    return respond(c, result);
  });

  // POST /api/assignments - 과제 생성
  app.post('/assignments', async (c) => {
    const userId = c.get('userId');
    const userRole = c.get('userRole');

    if (!userId || userRole !== 'instructor') {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } }, 403);
    }

    const body = await c.req.json();
    const parsed = AssignmentCreateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(c, failure(400, 'INVALID_REQUEST', 'Invalid request', parsed.error.format()));
    }

    const supabase = getSupabase(c);
    const result = await createAssignment(supabase, userId, parsed.data);

    return respond(c, result);
  });

  // PUT /api/assignments/:id - 과제 수정
  app.put('/assignments/:id', async (c) => {
    const userId = c.get('userId');
    const userRole = c.get('userRole');

    if (!userId || userRole !== 'instructor') {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } }, 403);
    }

    const assignmentId = c.req.param('id');
    const body = await c.req.json();
    const parsed = AssignmentUpdateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(c, failure(400, 'INVALID_REQUEST', 'Invalid request', parsed.error.format()));
    }

    const supabase = getSupabase(c);
    const result = await updateAssignment(supabase, userId, assignmentId, parsed.data);

    return respond(c, result);
  });

  // PUT /api/assignments/:id/close - 과제 마감
  app.put('/assignments/:id/close', async (c) => {
    const userId = c.get('userId');
    const userRole = c.get('userRole');

    if (!userId || userRole !== 'instructor') {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } }, 403);
    }

    const assignmentId = c.req.param('id');
    const supabase = getSupabase(c);
    const result = await closeAssignment(supabase, userId, assignmentId);

    return respond(c, result);
  });
};
```

---

### 3. Frontend Modules

#### 3.1 Assignment Form (`src/features/assignment/components/assignment-form.tsx`)
**기능**: 과제 생성/수정 폼
```typescript
'use client';

interface AssignmentFormProps {
  courseId: string;
  assignment?: Assignment;
  onSuccess?: () => void;
}

export const AssignmentForm = ({ courseId, assignment, onSuccess }: AssignmentFormProps) => {
  const isEdit = Boolean(assignment);

  const form = useForm<AssignmentCreateRequest>({
    resolver: zodResolver(AssignmentCreateRequestSchema),
    defaultValues: {
      courseId,
      title: assignment?.title ?? '',
      description: assignment?.description ?? '',
      dueDate: assignment?.dueDate ?? '',
      weight: assignment?.weight ?? 0,
      allowLate: assignment?.allowLate ?? false,
      allowResubmit: assignment?.allowResubmit ?? false,
      status: 'draft',
    },
  });

  const create = useCreateAssignment();
  const update = useUpdateAssignment();

  const onSubmit = (data: AssignmentCreateRequest) => {
    if (isEdit) {
      update.mutate({ id: assignment.id, ...data }, { onSuccess });
    } else {
      create.mutate(data, { onSuccess });
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="title">제목 (필수)</Label>
        <Input id="title" {...form.register('title')} />
        {form.formState.errors.title && (
          <p className="text-sm text-red-500">{form.formState.errors.title.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="description">설명 (선택)</Label>
        <Textarea id="description" {...form.register('description')} rows={5} />
      </div>

      <div>
        <Label htmlFor="dueDate">마감일 (필수)</Label>
        <Input id="dueDate" type="datetime-local" {...form.register('dueDate')} />
        {form.formState.errors.dueDate && (
          <p className="text-sm text-red-500">{form.formState.errors.dueDate.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="weight">점수 비중 (0~100)</Label>
        <Input id="weight" type="number" min={0} max={100} {...form.register('weight', { valueAsNumber: true })} />
        {form.formState.errors.weight && (
          <p className="text-sm text-red-500">{form.formState.errors.weight.message}</p>
        )}
      </div>

      <div className="flex gap-4">
        <label className="flex items-center gap-2">
          <Checkbox {...form.register('allowLate')} />
          <span>지각 제출 허용</span>
        </label>

        <label className="flex items-center gap-2">
          <Checkbox {...form.register('allowResubmit')} />
          <span>재제출 허용</span>
        </label>
      </div>

      <div className="flex gap-2">
        <Button type="submit" loading={create.isPending || update.isPending}>
          {isEdit ? '수정' : '임시저장'}
        </Button>

        {!isEdit && (
          <Button
            type="button"
            onClick={() => {
              form.setValue('status', 'published');
              form.handleSubmit(onSubmit)();
            }}
          >
            게시하기
          </Button>
        )}
      </div>
    </form>
  );
};
```

**QA Sheet**:
- [ ] 모든 필드가 정상적으로 입력되는가?
- [ ] 마감일이 과거일 경우 에러가 표시되는가?
- [ ] 점수 비중 범위(0~100) 검증이 동작하는가?
- [ ] 임시저장 vs 게시하기 버튼이 구분되어 동작하는가?
- [ ] 수정 모드에서 기존 값이 폼에 표시되는가?

#### 3.2 useCreateAssignment Hook (`src/features/assignment/hooks/useCreateAssignment.ts`)
**기능**: 과제 생성 mutation
```typescript
'use client';

export const useCreateAssignment = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: AssignmentCreateRequest) => {
      const { data: response } = await apiClient.post('/api/assignments', data);
      return AssignmentResponseSchema.parse(response);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['assignments', data.courseId] });
      const message = data.status === 'published' ? '과제가 게시되었습니다' : '임시저장되었습니다';
      toast({ title: '과제 생성 완료', description: message });
    },
    onError: (error) => {
      const message = extractApiErrorMessage(error, '과제 생성에 실패했습니다');
      toast({ title: '생성 실패', description: message, variant: 'destructive' });
    },
  });
};
```

#### 3.3 useCloseAssignment Hook (`src/features/assignment/hooks/useCloseAssignment.ts`)
**기능**: 과제 마감 mutation
```typescript
'use client';

export const useCloseAssignment = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (assignmentId: string) => {
      const { data } = await apiClient.put(`/api/assignments/${assignmentId}/close`);
      return AssignmentResponseSchema.parse(data);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['assignments', data.courseId] });
      toast({ title: '과제 마감', description: '과제가 마감되었습니다' });
    },
    onError: (error) => {
      const message = extractApiErrorMessage(error, '과제 마감에 실패했습니다');
      toast({ title: '마감 실패', description: message, variant: 'destructive' });
    },
  });
};
```
