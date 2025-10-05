import { z } from 'zod';
import { scoreSchema } from '@/lib/validators/score';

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

export type GradeSubmissionRequest = z.infer<
  typeof GradeSubmissionRequestSchema
>;
export type ResubmitRequest = z.infer<typeof ResubmitRequestSchema>;
export type SubmissionWithStudent = z.infer<
  typeof SubmissionWithStudentSchema
>;
