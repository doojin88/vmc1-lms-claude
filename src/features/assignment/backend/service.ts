import type { SupabaseClient } from '@supabase/supabase-js';
import type { HandlerResult } from '@/backend/http/response';
import { success, failure } from '@/backend/http/response';
import type { AssignmentDetailResponse, CourseAssignmentsResponse } from './schema';
import { assignmentErrorCodes, type AssignmentServiceError } from './error';

const ASSIGNMENTS_TABLE = 'assignments';
const ENROLLMENTS_TABLE = 'enrollments';
const SUBMISSIONS_TABLE = 'submissions';
const COURSES_TABLE = 'courses';

export const getAssignmentDetail = async (
  client: SupabaseClient,
  userId: string,
  assignmentId: string
): Promise<HandlerResult<AssignmentDetailResponse, AssignmentServiceError, unknown>> => {
  const { data: assignment, error: assignmentError } = await client
    .from(ASSIGNMENTS_TABLE)
    .select('*, courses!assignments_course_id_fkey(id)')
    .eq('id', assignmentId)
    .eq('status', 'published')
    .maybeSingle();

  if (assignmentError) {
    return failure(500, assignmentErrorCodes.dbQueryFailed, assignmentError.message);
  }

  if (!assignment) {
    return failure(404, assignmentErrorCodes.assignmentNotFound, '과제를 찾을 수 없습니다');
  }

  const courseId = (assignment.courses as { id: string }).id;

  const { data: enrollment, error: enrollmentError } = await client
    .from(ENROLLMENTS_TABLE)
    .select('id')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .maybeSingle();

  if (enrollmentError) {
    return failure(500, assignmentErrorCodes.dbQueryFailed, enrollmentError.message);
  }

  if (!enrollment) {
    return failure(403, assignmentErrorCodes.notEnrolled, '수강 중인 코스가 아닙니다');
  }

  const { data: submission } = await client
    .from(SUBMISSIONS_TABLE)
    .select('*')
    .eq('assignment_id', assignmentId)
    .eq('user_id', userId)
    .maybeSingle();

  const row = assignment as Record<string, unknown>;

  return success({
    assignment: {
      id: String(row.id),
      course_id: courseId,
      title: String(row.title),
      description: row.description as string | null,
      due_date: String(row.due_date),
      weight: Number(row.weight),
      allow_late: Boolean(row.allow_late),
      allow_resubmit: Boolean(row.allow_resubmit),
      status: row.status as 'draft' | 'published' | 'closed',
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    },
    submission: submission
      ? {
          id: submission.id,
          assignment_id: submission.assignment_id,
          user_id: submission.user_id,
          content_text: submission.content_text,
          content_link: submission.content_link,
          is_late: submission.is_late,
          status: submission.status as 'submitted' | 'graded' | 'resubmission_required',
          score: submission.score,
          feedback: submission.feedback,
          submitted_at: submission.submitted_at,
        }
      : null,
  });
};

export const getCourseAssignments = async (
  client: SupabaseClient,
  userId: string,
  courseId: string
): Promise<HandlerResult<CourseAssignmentsResponse, AssignmentServiceError, unknown>> => {
  const { data: enrollment, error: enrollmentError } = await client
    .from(ENROLLMENTS_TABLE)
    .select('id')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .maybeSingle();

  if (enrollmentError) {
    return failure(500, assignmentErrorCodes.dbQueryFailed, enrollmentError.message);
  }

  if (!enrollment) {
    return failure(403, assignmentErrorCodes.notEnrolled, '수강 중인 코스가 아닙니다');
  }

  const { data: assignments, error } = await client
    .from(ASSIGNMENTS_TABLE)
    .select('id, title, due_date, weight, status')
    .eq('course_id', courseId)
    .eq('status', 'published')
    .order('due_date', { ascending: true });

  if (error) {
    return failure(500, assignmentErrorCodes.dbQueryFailed, error.message);
  }

  return success({
    assignments: (assignments || []).map((a) => ({
      id: a.id,
      title: a.title,
      due_date: a.due_date,
      weight: a.weight,
      status: a.status as 'draft' | 'published' | 'closed',
    })),
  });
};
