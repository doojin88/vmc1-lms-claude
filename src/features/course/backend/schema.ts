import { z } from 'zod';

export const CourseQuerySchema = z.object({
  q: z.string().optional(),
  category: z
    .array(z.enum(['web', 'mobile', 'data', 'ai', 'design', 'business']))
    .optional(),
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

// UC-008: 코스 생성 & 관리 스키마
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
