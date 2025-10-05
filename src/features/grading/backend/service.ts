import type { SupabaseClient } from '@supabase/supabase-js';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { gradingErrorCodes, type GradingServiceError } from './error';
import type {
  GradeSubmissionRequest,
  ResubmitRequest,
  SubmissionWithStudent,
} from './schema';
import type { SubmissionResponse } from '@/features/submission/backend/schema';

const SUBMISSIONS_TABLE = 'submissions';
const ASSIGNMENTS_TABLE = 'assignments';

export const getAssignmentSubmissions = async (
  client: SupabaseClient,
  instructorId: string,
  assignmentId: string
): Promise<
  HandlerResult<SubmissionWithStudent[], GradingServiceError, unknown>
> => {
  // 1. 과제 정보 및 강사 권한 확인
  const { data: assignment, error: assignmentError } = await client
    .from(ASSIGNMENTS_TABLE)
    .select('id, course_id, courses!inner(instructor_id)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (assignmentError || !assignment) {
    return failure(
      404,
      gradingErrorCodes.submissionNotFound,
      '과제를 찾을 수 없습니다'
    );
  }

  const courseData = assignment.courses as any;
  if (courseData.instructor_id !== instructorId) {
    return failure(403, gradingErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 2. 제출물 목록 조회 (학습자 정보 포함)
  const { data, error } = await client
    .from(SUBMISSIONS_TABLE)
    .select(
      `
      id,
      assignment_id,
      user_id,
      content_text,
      content_link,
      is_late,
      status,
      score,
      feedback,
      submitted_at,
      profiles!inner(name)
    `
    )
    .eq('assignment_id', assignmentId)
    .order('submitted_at', { ascending: true });

  if (error) {
    return failure(500, gradingErrorCodes.fetchFailed, error.message);
  }

  const mapped: SubmissionWithStudent[] = (data || []).map((row: any) => ({
    id: row.id,
    assignmentId: row.assignment_id,
    userId: row.user_id,
    userName: row.profiles.name,
    contentText: row.content_text,
    contentLink: row.content_link,
    isLate: row.is_late,
    status: row.status,
    score: row.score,
    feedback: row.feedback,
    submittedAt: row.submitted_at,
  }));

  return success(mapped);
};

export const gradeSubmission = async (
  client: SupabaseClient,
  instructorId: string,
  submissionId: string,
  request: GradeSubmissionRequest
): Promise<HandlerResult<SubmissionResponse, GradingServiceError, unknown>> => {
  // 1. 제출물 및 권한 확인
  const { data: submission, error: submissionError } = await client
    .from(SUBMISSIONS_TABLE)
    .select(
      `
      id,
      assignment_id,
      assignments!inner(course_id, courses!inner(instructor_id))
    `
    )
    .eq('id', submissionId)
    .maybeSingle();

  if (submissionError || !submission) {
    return failure(
      404,
      gradingErrorCodes.submissionNotFound,
      '제출물을 찾을 수 없습니다'
    );
  }

  const assignmentData = submission.assignments as any;
  const courseData = assignmentData.courses as any;
  if (courseData.instructor_id !== instructorId) {
    return failure(403, gradingErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 2. 채점 정보 업데이트
  const { data, error } = await client
    .from(SUBMISSIONS_TABLE)
    .update({
      score: request.score,
      feedback: request.feedback,
      status: 'graded',
      updated_at: new Date().toISOString(),
    })
    .eq('id', submissionId)
    .select()
    .single();

  if (error) {
    return failure(500, gradingErrorCodes.gradingFailed, error.message);
  }

  return success(mapSubmissionResponse(data));
};

export const requestResubmit = async (
  client: SupabaseClient,
  instructorId: string,
  submissionId: string,
  request: ResubmitRequest
): Promise<HandlerResult<SubmissionResponse, GradingServiceError, unknown>> => {
  // 1. 제출물 및 권한 확인
  const { data: submission, error: submissionError } = await client
    .from(SUBMISSIONS_TABLE)
    .select(
      `
      id,
      assignment_id,
      assignments!inner(course_id, courses!inner(instructor_id))
    `
    )
    .eq('id', submissionId)
    .maybeSingle();

  if (submissionError || !submission) {
    return failure(
      404,
      gradingErrorCodes.submissionNotFound,
      '제출물을 찾을 수 없습니다'
    );
  }

  const assignmentData = submission.assignments as any;
  const courseData = assignmentData.courses as any;
  if (courseData.instructor_id !== instructorId) {
    return failure(403, gradingErrorCodes.unauthorized, '권한이 없습니다');
  }

  // 2. 재제출 요청 상태로 변경
  const { data, error } = await client
    .from(SUBMISSIONS_TABLE)
    .update({
      feedback: request.feedback,
      status: 'resubmission_required',
      score: null, // 재제출 요청 시 점수 초기화
      updated_at: new Date().toISOString(),
    })
    .eq('id', submissionId)
    .select()
    .single();

  if (error) {
    return failure(500, gradingErrorCodes.gradingFailed, error.message);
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
