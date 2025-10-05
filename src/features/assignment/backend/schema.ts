import { z } from 'zod';
import { weightSchema } from '@/lib/validators/weight';

export const AssignmentParamsSchema = z.object({
  id: z.string().uuid(),
});

export const CourseAssignmentsParamsSchema = z.object({
  courseId: z.string().uuid(),
});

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
    updated_at: z.string(),
  }),
  submission: SubmissionSchema.nullable(),
});

export const CourseAssignmentsResponseSchema = z.object({
  assignments: z.array(
    z.object({
      id: z.string().uuid(),
      title: z.string(),
      due_date: z.string(),
      weight: z.number(),
      status: z.enum(['draft', 'published', 'closed']),
    })
  ),
});

export type AssignmentDetailResponse = z.infer<typeof AssignmentDetailResponseSchema>;
export type CourseAssignmentsResponse = z.infer<typeof CourseAssignmentsResponseSchema>;

// UC-006: Assignment 생성/수정/마감 스키마
export const AssignmentCreateRequestSchema = z
  .object({
    courseId: z.string().uuid(),
    title: z.string().min(1, '제목을 입력해주세요'),
    description: z.string().optional(),
    dueDate: z.string().datetime(),
    weight: weightSchema,
    allowLate: z.boolean().default(false),
    allowResubmit: z.boolean().default(false),
    status: z.enum(['draft', 'published']).optional().default('draft'),
  })
  .refine((data) => new Date(data.dueDate) > new Date(), {
    message: '마감일은 현재 시각 이후로 설정해주세요',
    path: ['dueDate'],
  });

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

export type AssignmentCreateRequest = z.infer<
  typeof AssignmentCreateRequestSchema
>;
export type AssignmentUpdateRequest = z.infer<
  typeof AssignmentUpdateRequestSchema
>;
export type AssignmentResponse = z.infer<typeof AssignmentResponseSchema>;
