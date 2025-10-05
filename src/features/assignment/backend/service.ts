import type { SupabaseClient } from '@supabase/supabase-js';
import type { HandlerResult } from '@/backend/http/response';
import { success, failure } from '@/backend/http/response';
import type {
  AssignmentDetailResponse,
  CourseAssignmentsResponse,
  AssignmentCreateRequest,
  AssignmentUpdateRequest,
  AssignmentResponse,
} from './schema';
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

// UC-006: 강사용 과제 관리 함수들

const checkCourseOwnership = async (
  client: SupabaseClient,
  instructorId: string,
  courseId: string
): Promise<boolean> => {
  const { data } = await client
    .from(COURSES_TABLE)
    .select('id')
    .eq('id', courseId)
    .eq('instructor_id', instructorId)
    .maybeSingle();

  return !!data;
};

export const getInstructorCourseAssignments = async (
  client: SupabaseClient,
  instructorId: string,
  courseId: string
): Promise<HandlerResult<AssignmentResponse[], AssignmentServiceError, unknown>> => {
  const isOwner = await checkCourseOwnership(client, instructorId, courseId);
  if (!isOwner) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  const { data, error } = await client
    .from(ASSIGNMENTS_TABLE)
    .select(
      `
      *,
      submissions(count)
    `
    )
    .eq('course_id', courseId)
    .order('created_at', { ascending: false });

  if (error) {
    return failure(500, assignmentErrorCodes.dbQueryFailed, error.message);
  }

  const mapped = (data || []).map((row: any) => mapAssignmentResponse(row));
  return success(mapped);
};

export const createAssignment = async (
  client: SupabaseClient,
  instructorId: string,
  request: AssignmentCreateRequest
): Promise<HandlerResult<AssignmentResponse, AssignmentServiceError, unknown>> => {
  const isOwner = await checkCourseOwnership(
    client,
    instructorId,
    request.courseId
  );
  if (!isOwner) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  const { data, error } = await client
    .from(ASSIGNMENTS_TABLE)
    .insert({
      course_id: request.courseId,
      title: request.title,
      description: request.description ?? null,
      due_date: request.dueDate,
      weight: request.weight,
      allow_late: request.allowLate,
      allow_resubmit: request.allowResubmit,
      status: request.status ?? 'draft',
    })
    .select()
    .single();

  if (error) {
    return failure(500, assignmentErrorCodes.createFailed, error.message);
  }

  return success(mapAssignmentResponse(data));
};

export const updateAssignment = async (
  client: SupabaseClient,
  instructorId: string,
  assignmentId: string,
  request: AssignmentUpdateRequest
): Promise<HandlerResult<AssignmentResponse, AssignmentServiceError, unknown>> => {
  const { data: assignment } = await client
    .from(ASSIGNMENTS_TABLE)
    .select('id, course_id, status, courses!inner(instructor_id)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (!assignment) {
    return failure(
      404,
      assignmentErrorCodes.assignmentNotFound,
      '과제를 찾을 수 없습니다'
    );
  }

  const courseData = assignment.courses as any;
  if (courseData.instructor_id !== instructorId) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  if (assignment.status === 'published' || assignment.status === 'closed') {
    const restrictedFields = ['title', 'dueDate', 'weight'];
    const hasRestrictedUpdate = restrictedFields.some(
      (field) => request[field as keyof AssignmentUpdateRequest] !== undefined
    );

    if (hasRestrictedUpdate) {
      return failure(
        400,
        assignmentErrorCodes.updateFailed,
        '게시되거나 마감된 과제는 제목, 마감일, 비중을 수정할 수 없습니다'
      );
    }
  }

  const updateData: any = {
    updated_at: new Date().toISOString(),
  };

  if (request.title !== undefined) updateData.title = request.title;
  if (request.description !== undefined)
    updateData.description = request.description;
  if (request.dueDate !== undefined) updateData.due_date = request.dueDate;
  if (request.weight !== undefined) updateData.weight = request.weight;
  if (request.allowLate !== undefined)
    updateData.allow_late = request.allowLate;
  if (request.allowResubmit !== undefined)
    updateData.allow_resubmit = request.allowResubmit;

  const { data, error } = await client
    .from(ASSIGNMENTS_TABLE)
    .update(updateData)
    .eq('id', assignmentId)
    .select()
    .single();

  if (error) {
    return failure(500, assignmentErrorCodes.updateFailed, error.message);
  }

  return success(mapAssignmentResponse(data));
};

export const publishAssignment = async (
  client: SupabaseClient,
  instructorId: string,
  assignmentId: string
): Promise<HandlerResult<AssignmentResponse, AssignmentServiceError, unknown>> => {
  const { data: assignment } = await client
    .from(ASSIGNMENTS_TABLE)
    .select('id, status, courses!inner(instructor_id)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (!assignment) {
    return failure(
      404,
      assignmentErrorCodes.assignmentNotFound,
      '과제를 찾을 수 없습니다'
    );
  }

  const courseData = assignment.courses as any;
  if (courseData.instructor_id !== instructorId) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  if (assignment.status !== 'draft') {
    return failure(
      400,
      assignmentErrorCodes.publishFailed,
      'draft 상태 과제만 게시할 수 있습니다'
    );
  }

  const { data, error } = await client
    .from(ASSIGNMENTS_TABLE)
    .update({ status: 'published', updated_at: new Date().toISOString() })
    .eq('id', assignmentId)
    .select()
    .single();

  if (error) {
    return failure(500, assignmentErrorCodes.publishFailed, error.message);
  }

  return success(mapAssignmentResponse(data));
};

export const closeAssignment = async (
  client: SupabaseClient,
  instructorId: string,
  assignmentId: string
): Promise<HandlerResult<AssignmentResponse, AssignmentServiceError, unknown>> => {
  const { data: assignment } = await client
    .from(ASSIGNMENTS_TABLE)
    .select('id, status, courses!inner(instructor_id)')
    .eq('id', assignmentId)
    .maybeSingle();

  if (!assignment) {
    return failure(
      404,
      assignmentErrorCodes.assignmentNotFound,
      '과제를 찾을 수 없습니다'
    );
  }

  const courseData = assignment.courses as any;
  if (courseData.instructor_id !== instructorId) {
    return failure(403, assignmentErrorCodes.unauthorized, '권한이 없습니다');
  }

  const { data, error } = await client
    .from(ASSIGNMENTS_TABLE)
    .update({ status: 'closed', updated_at: new Date().toISOString() })
    .eq('id', assignmentId)
    .select()
    .single();

  if (error) {
    return failure(500, assignmentErrorCodes.closeFailed, error.message);
  }

  return success(mapAssignmentResponse(data));
};

const mapAssignmentResponse = (data: any): AssignmentResponse => ({
  id: data.id,
  courseId: data.course_id,
  title: data.title,
  description: data.description,
  dueDate: data.due_date,
  weight: data.weight,
  allowLate: data.allow_late,
  allowResubmit: data.allow_resubmit,
  status: data.status,
  submissionCount: data.submissions?.[0]?.count ?? 0,
  createdAt: data.created_at,
  updatedAt: data.updated_at,
});
