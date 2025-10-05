import type { SupabaseClient } from '@supabase/supabase-js';
import { checkDeadline } from '@/lib/utils/deadline-checker';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { submissionErrorCodes, type SubmissionServiceError } from './error';
import type { SubmissionRequest, SubmissionResponse } from './schema';

const ASSIGNMENTS_TABLE = 'assignments';
const ENROLLMENTS_TABLE = 'enrollments';
const SUBMISSIONS_TABLE = 'submissions';

export const submitAssignment = async (
  client: SupabaseClient,
  userId: string,
  request: SubmissionRequest
): Promise<HandlerResult<SubmissionResponse, SubmissionServiceError, unknown>> => {
  // 1. 과제 정보 조회
  const { data: assignment, error: assignmentError } = await client
    .from(ASSIGNMENTS_TABLE)
    .select('id, course_id, due_date, allow_late, allow_resubmit, status')
    .eq('id', request.assignmentId)
    .eq('status', 'published')
    .maybeSingle();

  if (assignmentError) {
    return failure(
      500,
      submissionErrorCodes.submissionFailed,
      assignmentError.message
    );
  }

  if (!assignment) {
    return failure(
      404,
      submissionErrorCodes.assignmentNotFound,
      '과제를 찾을 수 없습니다'
    );
  }

  // 2. 수강 등록 확인
  const { data: enrollment } = await client
    .from(ENROLLMENTS_TABLE)
    .select('id')
    .eq('user_id', userId)
    .eq('course_id', assignment.course_id)
    .maybeSingle();

  if (!enrollment) {
    return failure(
      403,
      submissionErrorCodes.notEnrolled,
      '수강 중인 코스가 아닙니다'
    );
  }

  // 3. 마감일 검증
  const deadlineCheck = checkDeadline(
    assignment.due_date,
    assignment.allow_late,
    assignment.status
  );

  if (!deadlineCheck.canSubmit) {
    if (assignment.status === 'closed') {
      return failure(
        400,
        submissionErrorCodes.assignmentClosed,
        deadlineCheck.reason!
      );
    }
    return failure(
      400,
      submissionErrorCodes.deadlinePassed,
      deadlineCheck.reason!
    );
  }

  // 4. 기존 제출 확인
  const { data: existing } = await client
    .from(SUBMISSIONS_TABLE)
    .select('id')
    .eq('assignment_id', request.assignmentId)
    .eq('user_id', userId)
    .maybeSingle();

  // 5. 재제출 검증
  if (existing && !assignment.allow_resubmit) {
    return failure(
      400,
      submissionErrorCodes.resubmitNotAllowed,
      '이미 제출한 과제는 수정할 수 없습니다'
    );
  }

  // 6. 제출 처리
  const submissionData = {
    assignment_id: request.assignmentId,
    user_id: userId,
    content_text: request.contentText,
    content_link: request.contentLink ?? null,
    is_late: deadlineCheck.isLate,
    status: 'submitted' as const,
    submitted_at: new Date().toISOString(),
  };

  if (existing) {
    // 재제출 (UPDATE)
    const { data, error } = await client
      .from(SUBMISSIONS_TABLE)
      .update({
        ...submissionData,
        score: null, // 재제출 시 점수 초기화
        feedback: null,
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) {
      return failure(500, submissionErrorCodes.submissionFailed, error.message);
    }

    return success(mapSubmissionResponse(data));
  } else {
    // 신규 제출 (INSERT)
    const { data, error } = await client
      .from(SUBMISSIONS_TABLE)
      .insert(submissionData)
      .select()
      .single();

    if (error) {
      return failure(500, submissionErrorCodes.submissionFailed, error.message);
    }

    return success(mapSubmissionResponse(data));
  }
};

export const getMySubmission = async (
  client: SupabaseClient,
  userId: string,
  assignmentId: string
): Promise<
  HandlerResult<SubmissionResponse | null, SubmissionServiceError, unknown>
> => {
  const { data, error } = await client
    .from(SUBMISSIONS_TABLE)
    .select('*')
    .eq('assignment_id', assignmentId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return failure(500, submissionErrorCodes.fetchFailed, error.message);
  }

  if (!data) {
    return success(null);
  }

  return success(mapSubmissionResponse(data));
};

const mapSubmissionResponse = (data: any): SubmissionResponse => ({
  id: data.id,
  assignmentId: data.assignment_id,
  userId: data.user_id,
  contentText: data.content_text,
  contentLink: data.content_link,
  isLate: data.is_late,
  status: data.status,
  score: data.score,
  feedback: data.feedback,
  submittedAt: data.submitted_at,
  createdAt: data.created_at,
  updatedAt: data.updated_at,
});
