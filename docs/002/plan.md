# UC-002: 코스 탐색 & 수강신청 - Implementation Plan

## 개요

### Backend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Course Route | `src/features/course/backend/route.ts` | 코스 조회 및 수강신청 API 엔드포인트 |
| Course Service | `src/features/course/backend/service.ts` | 코스 조회, 수강신청 비즈니스 로직 |
| Course Schema | `src/features/course/backend/schema.ts` | 코스 요청/응답 스키마 |
| Course Error | `src/features/course/backend/error.ts` | 코스 관련 에러 코드 |
| Enrollment Route | `src/features/enrollment/backend/route.ts` | 수강신청 API 엔드포인트 |
| Enrollment Service | `src/features/enrollment/backend/service.ts` | 수강신청 비즈니스 로직 |
| Enrollment Schema | `src/features/enrollment/backend/schema.ts` | 수강신청 요청/응답 스키마 |
| Enrollment Error | `src/features/enrollment/backend/error.ts` | 수강신청 관련 에러 코드 |

### Frontend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Courses Page | `src/app/(protected)/courses/page.tsx` | 코스 카탈로그 페이지 |
| Course Detail Page | `src/app/(protected)/courses/[id]/page.tsx` | 코스 상세 페이지 |
| Course Card | `src/features/course/components/course-card.tsx` | 코스 카드 컴포넌트 |
| Course List | `src/features/course/components/course-list.tsx` | 코스 목록 컴포넌트 |
| Course Filter | `src/features/course/components/course-filter.tsx` | 검색/필터 컴포넌트 |
| Course Detail | `src/features/course/components/course-detail.tsx` | 코스 상세 정보 컴포넌트 |
| Enroll Button | `src/features/enrollment/components/enroll-button.tsx` | 수강신청 버튼 컴포넌트 |
| useCourses Hook | `src/features/course/hooks/useCourses.ts` | 코스 목록 조회 hook |
| useCourse Hook | `src/features/course/hooks/useCourse.ts` | 코스 상세 조회 hook |
| useEnroll Hook | `src/features/enrollment/hooks/useEnroll.ts` | 수강신청 mutation hook |

### Shared Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Course Types | `src/features/course/types.ts` | 코스 타입 정의 |
| Course Constants | `src/features/course/constants.ts` | 코스 상태, 카테고리 상수 |
| Role Guard | `src/lib/guards/role-guard.ts` | 역할 기반 접근 제어 유틸 |
| Query Params Builder | `src/lib/utils/query-params.ts` | 쿼리 파라미터 빌더 |

## Diagram

```mermaid
graph TB
    subgraph "Frontend - Courses Catalog"
        CP[Courses Page]
        CL[Course List]
        CC[Course Card]
        CF[Course Filter]
        UCH[useCourses Hook]

        CP --> CF
        CP --> CL
        CL --> CC
        CF --> UCH
        CL --> UCH
    end

    subgraph "Frontend - Course Detail"
        CDP[Course Detail Page]
        CD[Course Detail]
        EB[Enroll Button]
        UCDH[useCourse Hook]
        UEH[useEnroll Hook]

        CDP --> CD
        CDP --> EB
        CD --> UCDH
        EB --> UEH
    end

    subgraph "Backend - Course"
        CR[Course Route]
        CS[Course Service]
        CSC[Course Schema]
        CE[Course Error]

        CR --> CS
        CR --> CSC
        CS --> CE
    end

    subgraph "Backend - Enrollment"
        ER[Enrollment Route]
        ES[Enrollment Service]
        ESC[Enrollment Schema]
        EE[Enrollment Error]

        ER --> ES
        ER --> ESC
        ES --> EE
    end

    subgraph "Shared"
        CT[Course Types]
        CC_CONST[Course Constants]
        RG[Role Guard]
        QPB[Query Params Builder]
    end

    subgraph "Database"
        COURSES[courses]
        ENROLLMENTS[enrollments]
        PROFILES[profiles]
    end

    UCH -->|GET /api/courses| CR
    UCDH -->|GET /api/courses/:id| CR
    UEH -->|POST /api/enrollments| ER

    CS --> COURSES
    ES --> ENROLLMENTS
    ES --> COURSES
    ES --> PROFILES

    CF --> QPB
    EB --> RG
    CC --> CT
    CS --> CC_CONST
```

## Implementation Plan

### 1. Shared Modules

#### 1.1 Course Types (`src/features/course/types.ts`)
**기능**: 코스 타입 정의
```typescript
export type CourseStatus = 'draft' | 'published' | 'archived';
export type CourseCategory = 'web' | 'mobile' | 'data' | 'ai' | 'design' | 'business';
export type CourseDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface Course {
  id: string;
  instructorId: string;
  instructorName: string;
  title: string;
  description: string | null;
  category: CourseCategory | null;
  difficulty: CourseDifficulty | null;
  status: CourseStatus;
  enrollmentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseFilters {
  q?: string;
  category?: CourseCategory[];
  difficulty?: CourseDifficulty[];
  sortBy?: 'latest' | 'popular';
}
```

#### 1.2 Course Constants (`src/features/course/constants.ts`)
**기능**: 코스 관련 상수 정의
```typescript
export const COURSE_STATUSES: CourseStatus[] = ['draft', 'published', 'archived'];

export const COURSE_CATEGORIES: { value: CourseCategory; label: string }[] = [
  { value: 'web', label: '웹 개발' },
  { value: 'mobile', label: '모바일 개발' },
  { value: 'data', label: '데이터 사이언스' },
  { value: 'ai', label: '인공지능' },
  { value: 'design', label: '디자인' },
  { value: 'business', label: '비즈니스' },
];

export const COURSE_DIFFICULTIES: { value: CourseDifficulty; label: string }[] = [
  { value: 'beginner', label: '초급' },
  { value: 'intermediate', label: '중급' },
  { value: 'advanced', label: '고급' },
];

export const COURSE_SORT_OPTIONS = [
  { value: 'latest', label: '최신순' },
  { value: 'popular', label: '인기순' },
];
```

#### 1.3 Role Guard (`src/lib/guards/role-guard.ts`)
**기능**: 역할 기반 접근 제어
```typescript
export class RoleGuardError extends Error {
  constructor(message: string, public requiredRole: UserRole) {
    super(message);
    this.name = 'RoleGuardError';
  }
}

export const requireRole = (userRole: UserRole | null, requiredRole: UserRole): void => {
  if (userRole !== requiredRole) {
    throw new RoleGuardError(
      `이 기능은 ${requiredRole} 역할만 사용할 수 있습니다`,
      requiredRole
    );
  }
};

export const requireLearner = (userRole: UserRole | null): void => {
  requireRole(userRole, 'learner');
};

export const requireInstructor = (userRole: UserRole | null): void => {
  requireRole(userRole, 'instructor');
};
```

**Unit Test**:
```typescript
describe('Role Guard', () => {
  it('should allow matching role', () => {
    expect(() => requireLearner('learner')).not.toThrow();
  });

  it('should reject mismatched role', () => {
    expect(() => requireLearner('instructor')).toThrow(RoleGuardError);
  });

  it('should reject null role', () => {
    expect(() => requireLearner(null)).toThrow(RoleGuardError);
  });
});
```

#### 1.4 Query Params Builder (`src/lib/utils/query-params.ts`)
**기능**: URL 쿼리 파라미터 빌더
```typescript
export const buildQueryParams = (params: Record<string, any>): string => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    if (Array.isArray(value)) {
      value.forEach(v => searchParams.append(key, String(v)));
    } else {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return query ? `?${query}` : '';
};
```

**Unit Test**:
```typescript
describe('buildQueryParams', () => {
  it('should build query string from object', () => {
    const result = buildQueryParams({ q: 'test', page: 1 });
    expect(result).toBe('?q=test&page=1');
  });

  it('should handle array values', () => {
    const result = buildQueryParams({ category: ['web', 'mobile'] });
    expect(result).toBe('?category=web&category=mobile');
  });

  it('should skip null/undefined values', () => {
    const result = buildQueryParams({ q: 'test', category: null });
    expect(result).toBe('?q=test');
  });
});
```

---

### 2. Backend Modules

#### 2.1 Course Schema (`src/features/course/backend/schema.ts`)
**기능**: 코스 관련 Zod 스키마
```typescript
export const CourseQuerySchema = z.object({
  q: z.string().optional(),
  category: z.array(z.enum(['web', 'mobile', 'data', 'ai', 'design', 'business'])).optional(),
  difficulty: z.array(z.enum(['beginner', 'intermediate', 'advanced'])).optional(),
  sortBy: z.enum(['latest', 'popular']).optional(),
});

export const CourseParamsSchema = z.object({
  id: z.string().uuid(),
});

export const CourseResponseSchema = z.object({
  id: z.string().uuid(),
  instructorId: z.string().uuid(),
  instructorName: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  category: z.string().nullable(),
  difficulty: z.string().nullable(),
  status: z.enum(['draft', 'published', 'archived']),
  enrollmentCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const CourseListResponseSchema = z.array(CourseResponseSchema);

export type CourseQuery = z.infer<typeof CourseQuerySchema>;
export type CourseResponse = z.infer<typeof CourseResponseSchema>;
```

#### 2.2 Course Error (`src/features/course/backend/error.ts`)
**기능**: 코스 에러 코드
```typescript
export const courseErrorCodes = {
  fetchError: 'COURSE_FETCH_ERROR',
  notFound: 'COURSE_NOT_FOUND',
  validationError: 'COURSE_VALIDATION_ERROR',
  accessDenied: 'COURSE_ACCESS_DENIED',
} as const;

export type CourseServiceError = typeof courseErrorCodes[keyof typeof courseErrorCodes];
```

#### 2.3 Course Service (`src/features/course/backend/service.ts`)
**기능**: 코스 비즈니스 로직
```typescript
const COURSES_TABLE = 'courses';
const ENROLLMENTS_TABLE = 'enrollments';
const PROFILES_TABLE = 'profiles';

export const getPublishedCourses = async (
  client: SupabaseClient,
  query: CourseQuery
): Promise<HandlerResult<CourseResponse[], CourseServiceError, unknown>> => {
  let dbQuery = client
    .from(COURSES_TABLE)
    .select(`
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      status,
      created_at,
      updated_at,
      profiles!courses_instructor_id_fkey(name),
      enrollments(count)
    `)
    .eq('status', 'published');

  // 검색
  if (query.q) {
    dbQuery = dbQuery.or(`title.ilike.%${query.q}%,description.ilike.%${query.q}%`);
  }

  // 필터
  if (query.category && query.category.length > 0) {
    dbQuery = dbQuery.in('category', query.category);
  }

  if (query.difficulty && query.difficulty.length > 0) {
    dbQuery = dbQuery.in('difficulty', query.difficulty);
  }

  // 정렬
  if (query.sortBy === 'latest') {
    dbQuery = dbQuery.order('created_at', { ascending: false });
  } else if (query.sortBy === 'popular') {
    // enrollments count로 정렬 (구현 시 집계 쿼리 필요)
    dbQuery = dbQuery.order('created_at', { ascending: false });
  }

  const { data, error } = await dbQuery;

  if (error) {
    return failure(500, courseErrorCodes.fetchError, error.message);
  }

  const mapped = data.map(row => ({
    id: row.id,
    instructorId: row.instructor_id,
    instructorName: row.profiles?.name ?? 'Unknown',
    title: row.title,
    description: row.description,
    category: row.category,
    difficulty: row.difficulty,
    status: row.status,
    enrollmentCount: row.enrollments?.[0]?.count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  return success(mapped);
};

export const getCourseById = async (
  client: SupabaseClient,
  courseId: string
): Promise<HandlerResult<CourseResponse, CourseServiceError, unknown>> => {
  const { data, error } = await client
    .from(COURSES_TABLE)
    .select(`
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      status,
      created_at,
      updated_at,
      profiles!courses_instructor_id_fkey(name),
      enrollments(count)
    `)
    .eq('id', courseId)
    .eq('status', 'published')
    .maybeSingle();

  if (error) {
    return failure(500, courseErrorCodes.fetchError, error.message);
  }

  if (!data) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  const mapped = {
    id: data.id,
    instructorId: data.instructor_id,
    instructorName: data.profiles?.name ?? 'Unknown',
    title: data.title,
    description: data.description,
    category: data.category,
    difficulty: data.difficulty,
    status: data.status,
    enrollmentCount: data.enrollments?.[0]?.count ?? 0,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };

  return success(mapped);
};
```

**Unit Test**:
```typescript
describe('Course Service', () => {
  describe('getPublishedCourses', () => {
    it('should return published courses only', async () => {
      const result = await getPublishedCourses(mockClient, {});
      expect(result.ok).toBe(true);
      expect(result.data.every(c => c.status === 'published')).toBe(true);
    });

    it('should filter by category', async () => {
      const result = await getPublishedCourses(mockClient, { category: ['web'] });
      expect(result.data.every(c => c.category === 'web')).toBe(true);
    });

    it('should search by query', async () => {
      const result = await getPublishedCourses(mockClient, { q: 'React' });
      expect(result.data.every(c => c.title.includes('React'))).toBe(true);
    });
  });

  describe('getCourseById', () => {
    it('should return course by id', async () => {
      const result = await getCourseById(mockClient, validId);
      expect(result.ok).toBe(true);
      expect(result.data.id).toBe(validId);
    });

    it('should return 404 for non-existent course', async () => {
      const result = await getCourseById(mockClient, invalidId);
      expect(result.ok).toBe(false);
      expect(result.error.code).toBe(courseErrorCodes.notFound);
    });
  });
});
```

#### 2.4 Course Route (`src/features/course/backend/route.ts`)
**기능**: 코스 API 엔드포인트
```typescript
export const registerCourseRoutes = (app: Hono<AppEnv>) => {
  // GET /api/courses - 코스 목록 조회
  app.get('/courses', async (c) => {
    const query = c.req.query();
    const parsed = CourseQuerySchema.safeParse({
      q: query.q,
      category: query.category ? (Array.isArray(query.category) ? query.category : [query.category]) : undefined,
      difficulty: query.difficulty ? (Array.isArray(query.difficulty) ? query.difficulty : [query.difficulty]) : undefined,
      sortBy: query.sortBy,
    });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_QUERY', 'Invalid query parameters', parsed.error.format())
      );
    }

    const supabase = getSupabase(c);
    const result = await getPublishedCourses(supabase, parsed.data);

    return respond(c, result);
  });

  // GET /api/courses/:id - 코스 상세 조회
  app.get('/courses/:id', async (c) => {
    const parsed = CourseParamsSchema.safeParse({ id: c.req.param('id') });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_COURSE_ID', 'Invalid course id', parsed.error.format())
      );
    }

    const supabase = getSupabase(c);
    const result = await getCourseById(supabase, parsed.data.id);

    return respond(c, result);
  });
};
```

#### 2.5 Enrollment Schema (`src/features/enrollment/backend/schema.ts`)
**기능**: 수강신청 스키마
```typescript
export const EnrollmentRequestSchema = z.object({
  courseId: z.string().uuid(),
});

export const EnrollmentResponseSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  courseId: z.string().uuid(),
  enrolledAt: z.string(),
});

export type EnrollmentRequest = z.infer<typeof EnrollmentRequestSchema>;
export type EnrollmentResponse = z.infer<typeof EnrollmentResponseSchema>;
```

#### 2.6 Enrollment Error (`src/features/enrollment/backend/error.ts`)
**기능**: 수강신청 에러 코드
```typescript
export const enrollmentErrorCodes = {
  alreadyEnrolled: 'ALREADY_ENROLLED',
  courseNotFound: 'ENROLLMENT_COURSE_NOT_FOUND',
  enrollmentFailed: 'ENROLLMENT_FAILED',
  roleNotAllowed: 'ENROLLMENT_ROLE_NOT_ALLOWED',
} as const;

export type EnrollmentServiceError = typeof enrollmentErrorCodes[keyof typeof enrollmentErrorCodes];
```

#### 2.7 Enrollment Service (`src/features/enrollment/backend/service.ts`)
**기능**: 수강신청 비즈니스 로직
```typescript
export const enrollCourse = async (
  client: SupabaseClient,
  userId: string,
  userRole: string,
  courseId: string
): Promise<HandlerResult<EnrollmentResponse, EnrollmentServiceError, unknown>> => {
  // 1. 역할 검증
  if (userRole !== 'learner') {
    return failure(403, enrollmentErrorCodes.roleNotAllowed, '강사 계정은 수강신청할 수 없습니다');
  }

  // 2. 코스 존재 및 상태 확인
  const { data: course, error: courseError } = await client
    .from('courses')
    .select('id, status')
    .eq('id', courseId)
    .eq('status', 'published')
    .maybeSingle();

  if (courseError) {
    return failure(500, enrollmentErrorCodes.enrollmentFailed, courseError.message);
  }

  if (!course) {
    return failure(404, enrollmentErrorCodes.courseNotFound, '존재하지 않거나 접근할 수 없는 코스입니다');
  }

  // 3. 중복 수강 확인
  const { data: existing } = await client
    .from('enrollments')
    .select('id')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .maybeSingle();

  if (existing) {
    return failure(409, enrollmentErrorCodes.alreadyEnrolled, '이미 수강 중인 코스입니다');
  }

  // 4. 수강신청 생성
  const { data, error } = await client
    .from('enrollments')
    .insert({
      user_id: userId,
      course_id: courseId,
    })
    .select('id, user_id, course_id, enrolled_at')
    .single();

  if (error) {
    return failure(500, enrollmentErrorCodes.enrollmentFailed, error.message);
  }

  return success({
    id: data.id,
    userId: data.user_id,
    courseId: data.course_id,
    enrolledAt: data.enrolled_at,
  });
};
```

**Unit Test**:
```typescript
describe('Enrollment Service', () => {
  it('should enroll learner successfully', async () => {
    const result = await enrollCourse(mockClient, userId, 'learner', courseId);
    expect(result.ok).toBe(true);
    expect(result.data.courseId).toBe(courseId);
  });

  it('should reject instructor role', async () => {
    const result = await enrollCourse(mockClient, userId, 'instructor', courseId);
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(enrollmentErrorCodes.roleNotAllowed);
  });

  it('should reject duplicate enrollment', async () => {
    await enrollCourse(mockClient, userId, 'learner', courseId);
    const result = await enrollCourse(mockClient, userId, 'learner', courseId);
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(enrollmentErrorCodes.alreadyEnrolled);
  });
});
```

#### 2.8 Enrollment Route (`src/features/enrollment/backend/route.ts`)
**기능**: 수강신청 API 엔드포인트
```typescript
export const registerEnrollmentRoutes = (app: Hono<AppEnv>) => {
  app.post('/enrollments', async (c) => {
    // 인증 정보 추출 (미들웨어에서 주입된다고 가정)
    const userId = c.get('userId'); // 인증 미들웨어에서 설정
    const userRole = c.get('userRole');

    if (!userId || !userRole) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    const body = await c.req.json();
    const parsed = EnrollmentRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_ENROLLMENT_REQUEST', 'Invalid request data', parsed.error.format())
      );
    }

    const supabase = getSupabase(c);
    const result = await enrollCourse(supabase, userId, userRole, parsed.data.courseId);

    return respond(c, result);
  });
};
```

---

### 3. Frontend Modules

#### 3.1 Course Filter (`src/features/course/components/course-filter.tsx`)
**기능**: 검색 및 필터 UI
```typescript
'use client';

interface CourseFilterProps {
  filters: CourseFilters;
  onChange: (filters: CourseFilters) => void;
}

export const CourseFilter = ({ filters, onChange }: CourseFilterProps) => {
  return (
    <div className="flex flex-col gap-4">
      <Input
        type="search"
        placeholder="코스 검색..."
        value={filters.q ?? ''}
        onChange={(e) => onChange({ ...filters, q: e.target.value })}
      />

      <Select
        multiple
        value={filters.category ?? []}
        onChange={(value) => onChange({ ...filters, category: value })}
      >
        {COURSE_CATEGORIES.map(cat => (
          <option key={cat.value} value={cat.value}>{cat.label}</option>
        ))}
      </Select>

      <Select
        multiple
        value={filters.difficulty ?? []}
        onChange={(value) => onChange({ ...filters, difficulty: value })}
      >
        {COURSE_DIFFICULTIES.map(diff => (
          <option key={diff.value} value={diff.value}>{diff.label}</option>
        ))}
      </Select>

      <Select
        value={filters.sortBy ?? 'latest'}
        onChange={(value) => onChange({ ...filters, sortBy: value as 'latest' | 'popular' })}
      >
        {COURSE_SORT_OPTIONS.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </Select>
    </div>
  );
};
```

**QA Sheet**:
- [ ] 검색어 입력 시 onChange가 호출되는가?
- [ ] 필터 변경 시 올바른 필터 객체가 전달되는가?
- [ ] 다중 선택이 가능한가?
- [ ] 초기 필터 값이 UI에 반영되는가?

#### 3.2 Course Card (`src/features/course/components/course-card.tsx`)
**기능**: 코스 카드 컴포넌트
```typescript
'use client';

interface CourseCardProps {
  course: Course;
  onClick: () => void;
}

export const CourseCard = ({ course, onClick }: CourseCardProps) => {
  return (
    <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={onClick}>
      <CardHeader>
        <CardTitle>{course.title}</CardTitle>
        <div className="text-sm text-gray-500">강사: {course.instructorName}</div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-700 line-clamp-2">{course.description}</p>
        <div className="flex gap-2 mt-2">
          {course.category && <Badge>{COURSE_CATEGORIES.find(c => c.value === course.category)?.label}</Badge>}
          {course.difficulty && <Badge variant="outline">{COURSE_DIFFICULTIES.find(d => d.value === course.difficulty)?.label}</Badge>}
        </div>
        <div className="text-sm text-gray-500 mt-2">수강생 {course.enrollmentCount}명</div>
      </CardContent>
    </Card>
  );
};
```

**QA Sheet**:
- [ ] 카드 클릭 시 onClick이 호출되는가?
- [ ] 코스 정보가 올바르게 표시되는가?
- [ ] 카테고리와 난이도 뱃지가 표시되는가?
- [ ] hover 효과가 동작하는가?

#### 3.3 useCourses Hook (`src/features/course/hooks/useCourses.ts`)
**기능**: 코스 목록 조회
```typescript
'use client';

export const useCourses = (filters: CourseFilters) => {
  const queryString = buildQueryParams(filters);

  return useQuery({
    queryKey: ['courses', filters],
    queryFn: async () => {
      const { data } = await apiClient.get(`/api/courses${queryString}`);
      return CourseListResponseSchema.parse(data);
    },
    staleTime: 5 * 60 * 1000,
  });
};
```

#### 3.4 useCourse Hook (`src/features/course/hooks/useCourse.ts`)
**기능**: 코스 상세 조회
```typescript
'use client';

export const useCourse = (courseId: string) => {
  return useQuery({
    queryKey: ['course', courseId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/api/courses/${courseId}`);
      return CourseResponseSchema.parse(data);
    },
    enabled: Boolean(courseId),
    staleTime: 5 * 60 * 1000,
  });
};
```

#### 3.5 useEnroll Hook (`src/features/enrollment/hooks/useEnroll.ts`)
**기능**: 수강신청 mutation
```typescript
'use client';

export const useEnroll = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (courseId: string) => {
      const { data } = await apiClient.post('/api/enrollments', { courseId });
      return EnrollmentResponseSchema.parse(data);
    },
    onSuccess: () => {
      toast({ title: '수강신청 완료', description: '수강신청이 완료되었습니다' });
      queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      router.push('/dashboard');
    },
    onError: (error) => {
      const message = extractApiErrorMessage(error, '수강신청에 실패했습니다');
      toast({ title: '수강신청 실패', description: message, variant: 'destructive' });
    },
  });
};
```

#### 3.6 Enroll Button (`src/features/enrollment/components/enroll-button.tsx`)
**기능**: 수강신청 버튼
```typescript
'use client';

interface EnrollButtonProps {
  courseId: string;
}

export const EnrollButton = ({ courseId }: EnrollButtonProps) => {
  const { user } = useCurrentUser();
  const enroll = useEnroll();

  const handleEnroll = () => {
    if (!user) {
      // 로그인 페이지로 리다이렉트
      return;
    }

    if (user.role !== 'learner') {
      // 역할 에러 표시
      return;
    }

    enroll.mutate(courseId);
  };

  return (
    <Button onClick={handleEnroll} loading={enroll.isPending}>
      수강신청
    </Button>
  );
};
```

**QA Sheet**:
- [ ] 버튼 클릭 시 수강신청이 정상적으로 처리되는가?
- [ ] 로딩 상태가 표시되는가?
- [ ] 성공 시 대시보드로 리다이렉트되는가?
- [ ] 실패 시 에러 메시지가 토스트로 표시되는가?
- [ ] Instructor 역할은 버튼을 클릭할 수 없는가?
- [ ] 중복 수강신청 에러가 올바르게 표시되는가?
