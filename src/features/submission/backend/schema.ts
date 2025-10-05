import { z } from 'zod';
import { optionalUrlSchema } from '@/lib/validators/url';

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
