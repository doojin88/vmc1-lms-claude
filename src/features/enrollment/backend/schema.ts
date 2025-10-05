import { z } from 'zod';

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
