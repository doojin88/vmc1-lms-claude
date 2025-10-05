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
