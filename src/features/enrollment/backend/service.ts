import type { SupabaseClient } from '@supabase/supabase-js';
import type { HandlerResult } from '@/backend/http/response';
import { success, failure } from '@/backend/http/response';
import type { EnrollmentResponse } from './schema';
import { enrollmentErrorCodes, type EnrollmentServiceError } from './error';

const COURSES_TABLE = 'courses';
const ENROLLMENTS_TABLE = 'enrollments';

export const enrollCourse = async (
  client: SupabaseClient,
  userId: string,
  userRole: string,
  courseId: string
): Promise<HandlerResult<EnrollmentResponse, EnrollmentServiceError, unknown>> => {
  if (userRole !== 'learner') {
    return failure(
      403,
      enrollmentErrorCodes.roleNotAllowed,
      '강사 계정은 수강신청할 수 없습니다'
    );
  }

  const { data: course, error: courseError } = await client
    .from(COURSES_TABLE)
    .select('id, status')
    .eq('id', courseId)
    .eq('status', 'published')
    .maybeSingle();

  if (courseError) {
    return failure(500, enrollmentErrorCodes.enrollmentFailed, courseError.message);
  }

  if (!course) {
    return failure(
      404,
      enrollmentErrorCodes.courseNotFound,
      '존재하지 않거나 접근할 수 없는 코스입니다'
    );
  }

  const { data: existing } = await client
    .from(ENROLLMENTS_TABLE)
    .select('id')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .maybeSingle();

  if (existing) {
    return failure(409, enrollmentErrorCodes.alreadyEnrolled, '이미 수강 중인 코스입니다');
  }

  const { data, error } = await client
    .from(ENROLLMENTS_TABLE)
    .insert({
      user_id: userId,
      course_id: courseId,
    })
    .select('id, user_id, course_id, enrolled_at')
    .single();

  if (error) {
    return failure(500, enrollmentErrorCodes.enrollmentFailed, error.message);
  }

  return success({
    id: data.id,
    userId: data.user_id,
    courseId: data.course_id,
    enrolledAt: data.enrolled_at,
  });
};
