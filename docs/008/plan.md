# UC-008: 코스 생성 & 관리 - Implementation Plan

## 개요

### Backend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Course Schema | `src/features/course/backend/schema.ts` | 코스 생성/수정 요청 스키마 확장 |
| Course Error | `src/features/course/backend/error.ts` | 코스 관리 에러 코드 추가 |
| Course Service | `src/features/course/backend/service.ts` | 코스 CRUD 및 상태 관리 로직 |
| Course Route | `src/features/course/backend/route.ts` | 강사용 코스 관리 API 엔드포인트 |

### Frontend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Instructor Courses Page | `src/app/(protected)/instructor/courses/page.tsx` | 강사 코스 관리 페이지 |
| Course Form | `src/features/course/components/CourseForm.tsx` | 코스 생성/수정 폼 |
| Course Status Badge | `src/features/course/components/CourseStatusBadge.tsx` | 코스 상태 표시 뱃지 |
| useInstructorCourses Hook | `src/features/course/hooks/useInstructorCourses.ts` | 강사 코스 목록 조회 hook |
| useCreateCourse Hook | `src/features/course/hooks/useCreateCourse.ts` | 코스 생성 hook |
| useUpdateCourse Hook | `src/features/course/hooks/useUpdateCourse.ts` | 코스 수정 hook |
| usePublishCourse Hook | `src/features/course/hooks/usePublishCourse.ts` | 코스 게시 hook |
| useArchiveCourse Hook | `src/features/course/hooks/useArchiveCourse.ts` | 코스 보관 hook |
| useDeleteCourse Hook | `src/features/course/hooks/useDeleteCourse.ts` | 코스 삭제 hook |
| Course DTO | `src/features/course/lib/dto.ts` | 프론트엔드 타입 재노출 |

## Diagram

```mermaid
graph TB
    subgraph "Frontend - Instructor"
        ICP[Instructor Courses Page]
        CF[Course Form]
        CSB[Course Status Badge]
        UIC[useInstructorCourses]
        UCC[useCreateCourse]
        UUC[useUpdateCourse]
        UPC[usePublishCourse]
        UAC[useArchiveCourse]
        UDC[useDeleteCourse]

        ICP --> CF
        ICP --> CSB
        ICP --> UIC
        CF --> UCC
        CF --> UUC
        ICP --> UPC
        ICP --> UAC
        ICP --> UDC
    end

    subgraph Backend
        CR[Course Route]
        CS[Course Service]
        CSC[Course Schema]
        CE[Course Error]

        CR --> CS
        CR --> CSC
        CS --> CE
    end

    subgraph Shared
        CDTO[Course DTO]
    end

    subgraph Database
        COURSES[courses]
        PROFILES[profiles]
        ENROLL[enrollments]
    end

    UIC -->|GET /api/instructor/courses| CR
    UCC -->|POST /api/instructor/courses| CR
    UUC -->|PUT /api/instructor/courses/:id| CR
    UPC -->|PUT /api/instructor/courses/:id/publish| CR
    UAC -->|PUT /api/instructor/courses/:id/archive| CR
    UDC -->|DELETE /api/instructor/courses/:id| CR

    CS --> COURSES
    CS --> PROFILES
    CS --> ENROLL
    CF --> CDTO
```

## Implementation Plan

### 1. Backend Modules

#### 1.1 Course Schema (`src/features/course/backend/schema.ts`)
**기능**: 코스 생성/수정 요청 스키마 확장
```typescript
export const CourseCreateRequestSchema = z.object({
  title: z.string().min(1, '제목을 입력해주세요'),
  description: z.string().min(1, '설명을 입력해주세요'),
  category: z.enum(['web', 'mobile', 'data', 'ai', 'design', 'business'], {
    errorMap: () => ({ message: '카테고리를 선택해주세요' }),
  }),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced'], {
    errorMap: () => ({ message: '난이도를 선택해주세요' }),
  }),
  curriculum: z.string().optional(),
  status: z.enum(['draft', 'published']).optional().default('draft'),
});

export const CourseUpdateRequestSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  category: z.enum(['web', 'mobile', 'data', 'ai', 'design', 'business']).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  curriculum: z.string().optional(),
});

export const InstructorCourseResponseSchema = z.object({
  id: z.string().uuid(),
  instructorId: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  difficulty: z.string(),
  curriculum: z.string().nullable(),
  status: z.enum(['draft', 'published', 'archived']),
  enrollmentCount: z.number(),
  averageRating: z.number(),
  totalRatings: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CourseCreateRequest = z.infer<typeof CourseCreateRequestSchema>;
export type CourseUpdateRequest = z.infer<typeof CourseUpdateRequestSchema>;
export type InstructorCourseResponse = z.infer<typeof InstructorCourseResponseSchema>;
```

#### 1.2 Course Error (`src/features/course/backend/error.ts`)
**기능**: 코스 관리 에러 코드 추가
```typescript
export const courseErrorCodes = {
  fetchError: 'COURSE_FETCH_ERROR',
  notFound: 'COURSE_NOT_FOUND',
  validationError: 'COURSE_VALIDATION_ERROR',
  accessDenied: 'COURSE_ACCESS_DENIED',
  createFailed: 'COURSE_CREATE_FAILED',
  updateFailed: 'COURSE_UPDATE_FAILED',
  publishFailed: 'COURSE_PUBLISH_FAILED',
  archiveFailed: 'COURSE_ARCHIVE_FAILED',
  deleteFailed: 'COURSE_DELETE_FAILED',
  unauthorized: 'COURSE_UNAUTHORIZED',
} as const;
```

#### 1.3 Course Service (`src/features/course/backend/service.ts`)
**기능**: 코스 CRUD 및 상태 관리 로직
```typescript
export const getInstructorCourses = async (
  client: SupabaseClient,
  instructorId: string
): Promise<HandlerResult<InstructorCourseResponse[], CourseServiceError, unknown>> => {
  const { data, error } = await client
    .from(COURSES_TABLE)
    .select(`
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      curriculum,
      status,
      average_rating,
      total_ratings,
      created_at,
      updated_at,
      enrollments(count)
    `)
    .eq('instructor_id', instructorId)
    .order('created_at', { ascending: false });

  if (error) {
    return failure(500, courseErrorCodes.fetchError, error.message);
  }

  const mapped = (data as unknown[]).map((row: unknown) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      instructorId: String(r.instructor_id),
      title: String(r.title),
      description: r.description as string | null,
      category: String(r.category),
      difficulty: String(r.difficulty),
      curriculum: r.curriculum as string | null,
      status: r.status as 'draft' | 'published' | 'archived',
      enrollmentCount: ((r.enrollments as { count: number }[] | null)?.[0]?.count) ?? 0,
      averageRating: Number(r.average_rating) || 0,
      totalRatings: Number(r.total_ratings) || 0,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });

  return success(mapped);
};

export const createCourse = async (
  client: SupabaseClient,
  instructorId: string,
  request: CourseCreateRequest
): Promise<HandlerResult<InstructorCourseResponse, CourseServiceError, unknown>> => {
  const { data, error } = await client
    .from(COURSES_TABLE)
    .insert({
      instructor_id: instructorId,
      title: request.title,
      description: request.description,
      category: request.category,
      difficulty: request.difficulty,
      curriculum: request.curriculum,
      status: request.status || 'draft',
    })
    .select(`
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      curriculum,
      status,
      average_rating,
      total_ratings,
      created_at,
      updated_at
    `)
    .single();

  if (error) {
    return failure(500, courseErrorCodes.createFailed, error.message);
  }

  return success(mapInstructorCourseResponse(data));
};

export const updateCourse = async (
  client: SupabaseClient,
  instructorId: string,
  courseId: string,
  request: CourseUpdateRequest
): Promise<HandlerResult<InstructorCourseResponse, CourseServiceError, unknown>> => {
  // 소유권 검증
  const { data: course, error: fetchError } = await client
    .from(COURSES_TABLE)
    .select('id, instructor_id')
    .eq('id', courseId)
    .maybeSingle();

  if (fetchError) {
    return failure(500, courseErrorCodes.fetchError, fetchError.message);
  }

  if (!course) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  if (course.instructor_id !== instructorId) {
    return failure(403, courseErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 업데이트
  const { data, error } = await client
    .from(COURSES_TABLE)
    .update({
      ...request,
      updated_at: new Date().toISOString(),
    })
    .eq('id', courseId)
    .select(`
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      curriculum,
      status,
      average_rating,
      total_ratings,
      created_at,
      updated_at
    `)
    .single();

  if (error) {
    return failure(500, courseErrorCodes.updateFailed, error.message);
  }

  return success(mapInstructorCourseResponse(data));
};

export const publishCourse = async (
  client: SupabaseClient,
  instructorId: string,
  courseId: string
): Promise<HandlerResult<InstructorCourseResponse, CourseServiceError, unknown>> => {
  // 소유권 검증 및 상태 확인
  const { data: course, error: fetchError } = await client
    .from(COURSES_TABLE)
    .select('id, instructor_id, status')
    .eq('id', courseId)
    .maybeSingle();

  if (fetchError) {
    return failure(500, courseErrorCodes.fetchError, fetchError.message);
  }

  if (!course) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  if (course.instructor_id !== instructorId) {
    return failure(403, courseErrorCodes.unauthorized, '권한이 없습니다');
  }

  if (course.status !== 'draft') {
    return failure(400, courseErrorCodes.publishFailed, 'draft 상태의 코스만 게시할 수 있습니다');
  }

  // 상태 변경
  const { data, error } = await client
    .from(COURSES_TABLE)
    .update({
      status: 'published',
      updated_at: new Date().toISOString(),
    })
    .eq('id', courseId)
    .select(`
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      curriculum,
      status,
      average_rating,
      total_ratings,
      created_at,
      updated_at
    `)
    .single();

  if (error) {
    return failure(500, courseErrorCodes.publishFailed, error.message);
  }

  return success(mapInstructorCourseResponse(data));
};

export const archiveCourse = async (
  client: SupabaseClient,
  instructorId: string,
  courseId: string
): Promise<HandlerResult<InstructorCourseResponse, CourseServiceError, unknown>> => {
  // 소유권 검증 및 상태 확인
  const { data: course, error: fetchError } = await client
    .from(COURSES_TABLE)
    .select('id, instructor_id, status')
    .eq('id', courseId)
    .maybeSingle();

  if (fetchError) {
    return failure(500, courseErrorCodes.fetchError, fetchError.message);
  }

  if (!course) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  if (course.instructor_id !== instructorId) {
    return failure(403, courseErrorCodes.unauthorized, '권한이 없습니다');
  }

  if (course.status !== 'published') {
    return failure(400, courseErrorCodes.archiveFailed, 'published 상태의 코스만 보관할 수 있습니다');
  }

  // 상태 변경
  const { data, error } = await client
    .from(COURSES_TABLE)
    .update({
      status: 'archived',
      updated_at: new Date().toISOString(),
    })
    .eq('id', courseId)
    .select(`
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      curriculum,
      status,
      average_rating,
      total_ratings,
      created_at,
      updated_at
    `)
    .single();

  if (error) {
    return failure(500, courseErrorCodes.archiveFailed, error.message);
  }

  return success(mapInstructorCourseResponse(data));
};

export const deleteCourse = async (
  client: SupabaseClient,
  instructorId: string,
  courseId: string
): Promise<HandlerResult<void, CourseServiceError, unknown>> => {
  // 소유권 검증 및 상태 확인
  const { data: course, error: fetchError } = await client
    .from(COURSES_TABLE)
    .select('id, instructor_id, status')
    .eq('id', courseId)
    .maybeSingle();

  if (fetchError) {
    return failure(500, courseErrorCodes.fetchError, fetchError.message);
  }

  if (!course) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  if (course.instructor_id !== instructorId) {
    return failure(403, courseErrorCodes.unauthorized, '권한이 없습니다');
  }

  if (course.status !== 'draft') {
    return failure(400, courseErrorCodes.deleteFailed, 'draft 상태의 코스만 삭제할 수 있습니다');
  }

  // 삭제
  const { error } = await client
    .from(COURSES_TABLE)
    .delete()
    .eq('id', courseId);

  if (error) {
    return failure(500, courseErrorCodes.deleteFailed, error.message);
  }

  return success(undefined);
};
```

**Unit Test**:
```typescript
describe('Course Service', () => {
  describe('createCourse', () => {
    it('should create course with draft status', async () => {
      const result = await createCourse(mockClient, instructorId, {
        title: 'Test Course',
        description: 'Test Description',
        category: 'web',
        difficulty: 'beginner',
      });
      expect(result.ok).toBe(true);
      expect(result.data.status).toBe('draft');
    });

    it('should create course with published status', async () => {
      const result = await createCourse(mockClient, instructorId, {
        title: 'Test Course',
        description: 'Test Description',
        category: 'web',
        difficulty: 'beginner',
        status: 'published',
      });
      expect(result.ok).toBe(true);
      expect(result.data.status).toBe('published');
    });
  });

  describe('updateCourse', () => {
    it('should update course if owner', async () => {
      const result = await updateCourse(mockClient, instructorId, courseId, {
        title: 'Updated Title',
      });
      expect(result.ok).toBe(true);
      expect(result.data.title).toBe('Updated Title');
    });

    it('should fail if not owner', async () => {
      const result = await updateCourse(mockClient, otherInstructorId, courseId, {
        title: 'Updated Title',
      });
      expect(result.ok).toBe(false);
      expect(result.errorCode).toBe('COURSE_UNAUTHORIZED');
    });
  });

  describe('publishCourse', () => {
    it('should publish draft course', async () => {
      const result = await publishCourse(mockClient, instructorId, draftCourseId);
      expect(result.ok).toBe(true);
      expect(result.data.status).toBe('published');
    });

    it('should fail if not draft', async () => {
      const result = await publishCourse(mockClient, instructorId, publishedCourseId);
      expect(result.ok).toBe(false);
      expect(result.errorCode).toBe('COURSE_PUBLISH_FAILED');
    });
  });

  describe('deleteCourse', () => {
    it('should delete draft course', async () => {
      const result = await deleteCourse(mockClient, instructorId, draftCourseId);
      expect(result.ok).toBe(true);
    });

    it('should fail if published or archived', async () => {
      const result = await deleteCourse(mockClient, instructorId, publishedCourseId);
      expect(result.ok).toBe(false);
      expect(result.errorCode).toBe('COURSE_DELETE_FAILED');
    });
  });
});
```

#### 1.4 Course Route (`src/features/course/backend/route.ts`)
**기능**: 강사용 코스 관리 API 엔드포인트
```typescript
export const registerCourseRoutes = (app: Hono<AppEnv>) => {
  // 기존 routes...

  // GET /api/instructor/courses - 강사 코스 목록 조회
  app.get('/instructor/courses', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    if (userRole !== 'instructor') {
      return c.json({ error: { code: 'FORBIDDEN', message: '강사만 접근 가능합니다' } }, 403);
    }

    const supabase = getSupabase(c.var);
    const result = await getInstructorCourses(supabase, userId);

    return respond(c, result);
  });

  // POST /api/instructor/courses - 코스 생성
  app.post('/instructor/courses', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    if (userRole !== 'instructor') {
      return c.json({ error: { code: 'FORBIDDEN', message: '강사만 접근 가능합니다' } }, 403);
    }

    const body = await c.req.json();
    const parsed = CourseCreateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'VALIDATION_ERROR', 'Invalid request', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await createCourse(supabase, userId, parsed.data);

    return respond(c, result);
  });

  // PUT /api/instructor/courses/:id - 코스 수정
  app.put('/instructor/courses/:id', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    if (userRole !== 'instructor') {
      return c.json({ error: { code: 'FORBIDDEN', message: '강사만 접근 가능합니다' } }, 403);
    }

    const courseId = c.req.param('id');
    const body = await c.req.json();
    const parsed = CourseUpdateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'VALIDATION_ERROR', 'Invalid request', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await updateCourse(supabase, userId, courseId, parsed.data);

    return respond(c, result);
  });

  // PUT /api/instructor/courses/:id/publish - 코스 게시
  app.put('/instructor/courses/:id/publish', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    if (userRole !== 'instructor') {
      return c.json({ error: { code: 'FORBIDDEN', message: '강사만 접근 가능합니다' } }, 403);
    }

    const courseId = c.req.param('id');
    const supabase = getSupabase(c.var);
    const result = await publishCourse(supabase, userId, courseId);

    return respond(c, result);
  });

  // PUT /api/instructor/courses/:id/archive - 코스 보관
  app.put('/instructor/courses/:id/archive', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    if (userRole !== 'instructor') {
      return c.json({ error: { code: 'FORBIDDEN', message: '강사만 접근 가능합니다' } }, 403);
    }

    const courseId = c.req.param('id');
    const supabase = getSupabase(c.var);
    const result = await archiveCourse(supabase, userId, courseId);

    return respond(c, result);
  });

  // DELETE /api/instructor/courses/:id - 코스 삭제
  app.delete('/instructor/courses/:id', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } }, 401);
    }

    if (userRole !== 'instructor') {
      return c.json({ error: { code: 'FORBIDDEN', message: '강사만 접근 가능합니다' } }, 403);
    }

    const courseId = c.req.param('id');
    const supabase = getSupabase(c.var);
    const result = await deleteCourse(supabase, userId, courseId);

    return respond(c, result);
  });
};
```

---

### 2. Frontend Modules

#### 2.1 Course DTO (`src/features/course/lib/dto.ts`)
**기능**: 프론트엔드 타입 재노출
```typescript
export type {
  CourseCreateRequest,
  CourseUpdateRequest,
  InstructorCourseResponse,
} from '../backend/schema';
```

#### 2.2 useInstructorCourses Hook (`src/features/course/hooks/useInstructorCourses.ts`)
**기능**: 강사 코스 목록 조회
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { InstructorCourseResponse } from '../lib/dto';

export const useInstructorCourses = () => {
  return useQuery({
    queryKey: ['instructor', 'courses'],
    queryFn: async () => {
      const response = await apiClient.get<InstructorCourseResponse[]>('/instructor/courses');
      return response.data;
    },
  });
};
```

#### 2.3 useCreateCourse Hook (`src/features/course/hooks/useCreateCourse.ts`)
**기능**: 코스 생성
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { CourseCreateRequest, InstructorCourseResponse } from '../lib/dto';

export const useCreateCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CourseCreateRequest) => {
      const response = await apiClient.post<InstructorCourseResponse>(
        '/instructor/courses',
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor', 'courses'] });
    },
  });
};
```

#### 2.4 useUpdateCourse Hook (`src/features/course/hooks/useUpdateCourse.ts`)
**기능**: 코스 수정
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { CourseUpdateRequest, InstructorCourseResponse } from '../lib/dto';

interface UseUpdateCourseParams {
  courseId: string;
}

export const useUpdateCourse = ({ courseId }: UseUpdateCourseParams) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CourseUpdateRequest) => {
      const response = await apiClient.put<InstructorCourseResponse>(
        `/instructor/courses/${courseId}`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor', 'courses'] });
    },
  });
};
```

#### 2.5 usePublishCourse Hook (`src/features/course/hooks/usePublishCourse.ts`)
**기능**: 코스 게시
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { InstructorCourseResponse } from '../lib/dto';

export const usePublishCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (courseId: string) => {
      const response = await apiClient.put<InstructorCourseResponse>(
        `/instructor/courses/${courseId}/publish`
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor', 'courses'] });
    },
  });
};
```

#### 2.6 useArchiveCourse Hook (`src/features/course/hooks/useArchiveCourse.ts`)
**기능**: 코스 보관
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { InstructorCourseResponse } from '../lib/dto';

export const useArchiveCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (courseId: string) => {
      const response = await apiClient.put<InstructorCourseResponse>(
        `/instructor/courses/${courseId}/archive`
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor', 'courses'] });
    },
  });
};
```

#### 2.7 useDeleteCourse Hook (`src/features/course/hooks/useDeleteCourse.ts`)
**기능**: 코스 삭제
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';

export const useDeleteCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (courseId: string) => {
      await apiClient.delete(`/instructor/courses/${courseId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor', 'courses'] });
    },
  });
};
```

#### 2.8 Course Status Badge (`src/features/course/components/CourseStatusBadge.tsx`)
**기능**: 코스 상태 뱃지
```typescript
'use client';

import { Badge } from '@/components/ui/badge';

interface CourseStatusBadgeProps {
  status: 'draft' | 'published' | 'archived';
}

export function CourseStatusBadge({ status }: CourseStatusBadgeProps) {
  const statusConfig = {
    draft: {
      label: '임시저장',
      variant: 'secondary' as const,
    },
    published: {
      label: '게시됨',
      variant: 'default' as const,
    },
    archived: {
      label: '보관됨',
      variant: 'destructive' as const,
    },
  };

  const config = statusConfig[status];

  return <Badge variant={config.variant}>{config.label}</Badge>;
}
```

**QA Sheet**:
- [ ] draft 상태는 "임시저장" 라벨과 secondary variant로 표시되는가?
- [ ] published 상태는 "게시됨" 라벨과 default variant로 표시되는가?
- [ ] archived 상태는 "보관됨" 라벨과 destructive variant로 표시되는가?

#### 2.9 Course Form (`src/features/course/components/CourseForm.tsx`)
**기능**: 코스 생성/수정 폼
```typescript
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateCourse } from '../hooks/useCreateCourse';
import { useUpdateCourse } from '../hooks/useUpdateCourse';
import type { InstructorCourseResponse } from '../lib/dto';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

const courseFormSchema = z.object({
  title: z.string().min(1, '제목을 입력해주세요'),
  description: z.string().min(1, '설명을 입력해주세요'),
  category: z.enum(['web', 'mobile', 'data', 'ai', 'design', 'business'], {
    errorMap: () => ({ message: '카테고리를 선택해주세요' }),
  }),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced'], {
    errorMap: () => ({ message: '난이도를 선택해주세요' }),
  }),
  curriculum: z.string().optional(),
});

type CourseFormValues = z.infer<typeof courseFormSchema>;

interface CourseFormProps {
  mode: 'create' | 'update';
  courseId?: string;
  defaultValues?: InstructorCourseResponse;
  onSuccess?: () => void;
}

export function CourseForm({
  mode,
  courseId,
  defaultValues,
  onSuccess,
}: CourseFormProps) {
  const createMutation = useCreateCourse();
  const updateMutation = useUpdateCourse({
    courseId: courseId || '',
  });

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: defaultValues
      ? {
          title: defaultValues.title,
          description: defaultValues.description || '',
          category: defaultValues.category as CourseFormValues['category'],
          difficulty: defaultValues.difficulty as CourseFormValues['difficulty'],
          curriculum: defaultValues.curriculum || '',
        }
      : {
          title: '',
          description: '',
          category: 'web',
          difficulty: 'beginner',
          curriculum: '',
        },
  });

  const handleSubmit = async (
    values: CourseFormValues,
    status?: 'draft' | 'published'
  ) => {
    if (mode === 'create') {
      await createMutation.mutateAsync({
        ...values,
        status,
      });
      onSuccess?.();
    } else {
      await updateMutation.mutateAsync(values);
      onSuccess?.();
    }
  };

  const error = createMutation.error || updateMutation.error;

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>
            {error instanceof Error ? error.message : '오류가 발생했습니다'}
          </AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form className="space-y-6">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>제목 *</FormLabel>
                <FormControl>
                  <Input {...field} disabled={form.formState.isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>설명 *</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    disabled={form.formState.isSubmitting}
                    rows={4}
                  />
                </FormControl>
                <FormDescription>코스에 대한 상세 설명을 입력하세요</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>카테고리 *</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={form.formState.isSubmitting}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="카테고리를 선택하세요" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="web">웹 개발</SelectItem>
                    <SelectItem value="mobile">모바일 개발</SelectItem>
                    <SelectItem value="data">데이터 분석</SelectItem>
                    <SelectItem value="ai">AI/ML</SelectItem>
                    <SelectItem value="design">디자인</SelectItem>
                    <SelectItem value="business">비즈니스</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="difficulty"
            render={({ field }) => (
              <FormItem>
                <FormLabel>난이도 *</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={form.formState.isSubmitting}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="난이도를 선택하세요" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="beginner">초급</SelectItem>
                    <SelectItem value="intermediate">중급</SelectItem>
                    <SelectItem value="advanced">고급</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="curriculum"
            render={({ field }) => (
              <FormItem>
                <FormLabel>커리큘럼</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    disabled={form.formState.isSubmitting}
                    rows={6}
                  />
                </FormControl>
                <FormDescription>
                  코스의 커리큘럼 및 학습 목표를 입력하세요 (선택)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex gap-3">
            {mode === 'create' ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={form.handleSubmit((values) =>
                    handleSubmit(values, 'draft')
                  )}
                  disabled={form.formState.isSubmitting}
                >
                  임시저장
                </Button>
                <Button
                  type="button"
                  onClick={form.handleSubmit((values) =>
                    handleSubmit(values, 'published')
                  )}
                  disabled={form.formState.isSubmitting}
                >
                  게시하기
                </Button>
              </>
            ) : (
              <Button
                type="button"
                onClick={form.handleSubmit((values) => handleSubmit(values))}
                disabled={form.formState.isSubmitting}
              >
                저장
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}
```

**QA Sheet**:
- [ ] 제목, 설명, 카테고리, 난이도 필드가 표시되는가?
- [ ] 카테고리 선택지가 정확하게 표시되는가?
- [ ] 난이도 선택지가 정확하게 표시되는가?
- [ ] 생성 모드에서 "임시저장", "게시하기" 버튼이 표시되는가?
- [ ] 수정 모드에서 "저장" 버튼이 표시되는가?
- [ ] 필수 필드 미입력 시 검증 오류가 표시되는가?
- [ ] 폼 제출 시 로딩 상태가 표시되는가?

#### 2.10 Instructor Courses Page (`src/app/(protected)/instructor/courses/page.tsx`)
**기능**: 강사 코스 관리 페이지
```typescript
'use client';

import { useState } from 'react';
import { useInstructorCourses } from '@/features/course/hooks/useInstructorCourses';
import { usePublishCourse } from '@/features/course/hooks/usePublishCourse';
import { useArchiveCourse } from '@/features/course/hooks/useArchiveCourse';
import { useDeleteCourse } from '@/features/course/hooks/useDeleteCourse';
import { CourseForm } from '@/features/course/components/CourseForm';
import { CourseStatusBadge } from '@/features/course/components/CourseStatusBadge';
import type { InstructorCourseResponse } from '@/features/course/lib/dto';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Edit, Send, Archive, Trash2 } from 'lucide-react';

export default function InstructorCoursesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'update'>('create');
  const [selectedCourse, setSelectedCourse] = useState<InstructorCourseResponse | null>(null);

  const { data: courses, isLoading } = useInstructorCourses();
  const publishMutation = usePublishCourse();
  const archiveMutation = useArchiveCourse();
  const deleteMutation = useDeleteCourse();

  const handleCreateClick = () => {
    setDialogMode('create');
    setSelectedCourse(null);
    setDialogOpen(true);
  };

  const handleEditClick = (course: InstructorCourseResponse) => {
    setDialogMode('update');
    setSelectedCourse(course);
    setDialogOpen(true);
  };

  const handlePublish = async (courseId: string) => {
    await publishMutation.mutateAsync(courseId);
  };

  const handleArchive = async (courseId: string) => {
    await archiveMutation.mutateAsync(courseId);
  };

  const handleDelete = async (courseId: string) => {
    if (confirm('정말 삭제하시겠습니까?')) {
      await deleteMutation.mutateAsync(courseId);
    }
  };

  const handleFormSuccess = () => {
    setDialogOpen(false);
    setSelectedCourse(null);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <p>로딩 중...</p>
      </div>
    );
  }

  const error = publishMutation.error || archiveMutation.error || deleteMutation.error;

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">내 코스</h1>
          <p className="text-gray-600 mt-2">코스를 생성하고 관리합니다</p>
        </div>
        <Button onClick={handleCreateClick}>
          <Plus className="w-4 h-4 mr-2" />
          새 코스 만들기
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>
            {error instanceof Error ? error.message : '오류가 발생했습니다'}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>코스 목록 ({courses?.length ?? 0}개)</CardTitle>
        </CardHeader>
        <CardContent>
          {!courses || courses.length === 0 ? (
            <p className="text-gray-500">아직 생성한 코스가 없습니다.</p>
          ) : (
            <div className="space-y-4">
              {courses.map((course) => (
                <Card key={course.id}>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{course.title}</h3>
                          <CourseStatusBadge status={course.status} />
                        </div>
                        <p className="text-sm text-gray-600 mb-2">
                          {course.description}
                        </p>
                        <div className="text-sm text-gray-500 space-y-1">
                          <p>
                            카테고리: {course.category} | 난이도: {course.difficulty}
                          </p>
                          <p>수강생: {course.enrollmentCount}명</p>
                          {course.totalRatings > 0 && (
                            <p>
                              평점: {course.averageRating.toFixed(1)} ({course.totalRatings}개)
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditClick(course)}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          수정
                        </Button>
                        {course.status === 'draft' && (
                          <>
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handlePublish(course.id)}
                              disabled={publishMutation.isPending}
                            >
                              <Send className="w-4 h-4 mr-1" />
                              게시
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(course.id)}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              삭제
                            </Button>
                          </>
                        )}
                        {course.status === 'published' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleArchive(course.id)}
                            disabled={archiveMutation.isPending}
                          >
                            <Archive className="w-4 h-4 mr-1" />
                            보관
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === 'create' ? '새 코스 만들기' : '코스 수정'}
            </DialogTitle>
          </DialogHeader>
          <CourseForm
            mode={dialogMode}
            courseId={selectedCourse?.id}
            defaultValues={selectedCourse || undefined}
            onSuccess={handleFormSuccess}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
```

**QA Sheet**:
- [ ] 로딩 상태가 표시되는가?
- [ ] 코스 목록이 정상적으로 표시되는가?
- [ ] 코스가 없을 때 안내 메시지가 표시되는가?
- [ ] 각 코스의 상태 뱃지가 표시되는가?
- [ ] draft 코스에서 "게시", "삭제" 버튼이 표시되는가?
- [ ] published 코스에서 "보관" 버튼이 표시되는가?
- [ ] archived 코스에서는 액션 버튼이 표시되지 않는가?
- [ ] "새 코스 만들기" 버튼 클릭 시 모달이 열리는가?
- [ ] "수정" 버튼 클릭 시 기존 데이터가 로드되는가?
- [ ] 모달에서 폼 제출 성공 시 모달이 닫히고 목록이 갱신되는가?
- [ ] 에러 발생 시 에러 메시지가 표시되는가?
