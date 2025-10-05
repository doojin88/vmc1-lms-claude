import { z } from 'zod';

export const AssignmentGradeSchema = z.object({
  assignmentId: z.string().uuid(),
  assignmentTitle: z.string(),
  weight: z.number(),
  dueDate: z.string(),
  submissionStatus: z.enum([
    'not_submitted',
    'submitted',
    'late',
    'graded',
    'resubmission_required',
  ]),
  isLate: z.boolean(),
  score: z.number().nullable(),
  feedback: z.string().nullable(),
  submittedAt: z.string().nullable(),
});

export const CourseGradeSchema = z.object({
  courseId: z.string().uuid(),
  courseTitle: z.string(),
  instructorName: z.string(),
  assignments: z.array(AssignmentGradeSchema),
  totalScore: z.number().nullable(),
  progress: z.object({
    submitted: z.number(),
    total: z.number(),
    percentage: z.number(),
  }),
});

export const MyGradesResponseSchema = z.object({
  courses: z.array(CourseGradeSchema),
});

export type AssignmentGrade = z.infer<typeof AssignmentGradeSchema>;
export type CourseGrade = z.infer<typeof CourseGradeSchema>;
export type MyGradesResponse = z.infer<typeof MyGradesResponseSchema>;
