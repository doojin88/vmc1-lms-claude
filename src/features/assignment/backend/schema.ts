import { z } from 'zod';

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
