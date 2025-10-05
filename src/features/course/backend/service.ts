import type { SupabaseClient } from '@supabase/supabase-js';
import type { HandlerResult } from '@/backend/http/response';
import { success, failure } from '@/backend/http/response';
import type {
  CourseQuery,
  CourseResponse,
  CourseCreateRequest,
  CourseUpdateRequest,
  InstructorCourseResponse,
} from './schema';
import { courseErrorCodes, type CourseServiceError } from './error';

const COURSES_TABLE = 'courses';
const ENROLLMENTS_TABLE = 'enrollments';
const PROFILES_TABLE = 'profiles';

export const getPublishedCourses = async (
  client: SupabaseClient,
  query: CourseQuery
): Promise<HandlerResult<CourseResponse[], CourseServiceError, unknown>> => {
  let dbQuery = client
    .from(COURSES_TABLE)
    .select(
      `
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      status,
      created_at,
      updated_at,
      profiles!courses_instructor_id_fkey(name),
      enrollments(count)
    `
    )
    .eq('status', 'published');

  if (query.q) {
    dbQuery = dbQuery.or(`title.ilike.%${query.q}%,description.ilike.%${query.q}%`);
  }

  if (query.category && query.category.length > 0) {
    dbQuery = dbQuery.in('category', query.category);
  }

  if (query.difficulty && query.difficulty.length > 0) {
    dbQuery = dbQuery.in('difficulty', query.difficulty);
  }

  if (query.sortBy === 'latest') {
    dbQuery = dbQuery.order('created_at', { ascending: false });
  } else if (query.sortBy === 'popular') {
    dbQuery = dbQuery.order('created_at', { ascending: false });
  } else {
    dbQuery = dbQuery.order('created_at', { ascending: false });
  }

  const { data, error } = await dbQuery;

  if (error) {
    return failure(500, courseErrorCodes.fetchError, error.message);
  }

  const mapped = (data as unknown[]).map((row: unknown) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      instructorId: String(r.instructor_id),
      instructorName: (r.profiles as { name: string } | null)?.name ?? 'Unknown',
      title: String(r.title),
      description: r.description as string | null,
      category: r.category as string | null,
      difficulty: r.difficulty as string | null,
      status: r.status as 'draft' | 'published' | 'archived',
      enrollmentCount: ((r.enrollments as { count: number }[] | null)?.[0]?.count) ?? 0,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });

  return success(mapped);
};

export const getCourseById = async (
  client: SupabaseClient,
  courseId: string
): Promise<HandlerResult<CourseResponse, CourseServiceError, unknown>> => {
  const { data, error } = await client
    .from(COURSES_TABLE)
    .select(
      `
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      status,
      created_at,
      updated_at,
      profiles!courses_instructor_id_fkey(name),
      enrollments(count)
    `
    )
    .eq('id', courseId)
    .eq('status', 'published')
    .maybeSingle();

  if (error) {
    return failure(500, courseErrorCodes.fetchError, error.message);
  }

  if (!data) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  const row = data as Record<string, unknown>;

  const mapped: CourseResponse = {
    id: String(row.id),
    instructorId: String(row.instructor_id),
    instructorName: (row.profiles as { name: string } | null)?.name ?? 'Unknown',
    title: String(row.title),
    description: row.description as string | null,
    category: row.category as string | null,
    difficulty: row.difficulty as string | null,
    status: row.status as 'draft' | 'published' | 'archived',
    enrollmentCount: ((row.enrollments as { count: number }[] | null)?.[0]?.count) ?? 0,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };

  return success(mapped);
};

export const getMyCourses = async (
  client: SupabaseClient,
  userId: string
): Promise<HandlerResult<CourseResponse[], CourseServiceError, unknown>> => {
  const { data, error } = await client
    .from(ENROLLMENTS_TABLE)
    .select(
      `
      courses!enrollments_course_id_fkey(
        id,
        instructor_id,
        title,
        description,
        category,
        difficulty,
        status,
        created_at,
        updated_at,
        profiles!courses_instructor_id_fkey(name)
      )
    `
    )
    .eq('user_id', userId);

  if (error) {
    return failure(500, courseErrorCodes.fetchError, error.message);
  }

  const courses = (data as unknown[])
    .map((row: unknown) => {
      const r = row as { courses: Record<string, unknown> };
      if (!r.courses) return null;
      const c = r.courses;
      return {
        id: String(c.id),
        instructorId: String(c.instructor_id),
        instructorName: (c.profiles as { name: string } | null)?.name ?? 'Unknown',
        title: String(c.title),
        description: c.description as string | null,
        category: c.category as string | null,
        difficulty: c.difficulty as string | null,
        status: c.status as 'draft' | 'published' | 'archived',
        enrollmentCount: 0,
        createdAt: String(c.created_at),
        updatedAt: String(c.updated_at),
      };
    })
    .filter((c) => c !== null) as CourseResponse[];

  return success(courses);
};

export const getInstructorCourses = async (
  client: SupabaseClient,
  instructorId: string
): Promise<HandlerResult<InstructorCourseResponse[], CourseServiceError, unknown>> => {
  const { data, error } = await client
    .from(COURSES_TABLE)
    .select(
      `
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      curriculum,
      status,
      created_at,
      updated_at,
      enrollments(count)
    `
    )
    .eq('instructor_id', instructorId)
    .order('created_at', { ascending: false });

  if (error) {
    return failure(500, courseErrorCodes.fetchError, error.message);
  }

  const mapped = (data as unknown[]).map((row: unknown) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      instructorId: String(r.instructor_id),
      title: String(r.title),
      description: r.description as string | null,
      category: String(r.category),
      difficulty: String(r.difficulty),
      curriculum: r.curriculum as string | null,
      status: r.status as 'draft' | 'published' | 'archived',
      enrollmentCount: ((r.enrollments as { count: number }[] | null)?.[0]?.count) ?? 0,
      averageRating: 0,
      totalRatings: 0,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });

  return success(mapped);
};

export const createCourse = async (
  client: SupabaseClient,
  instructorId: string,
  data: CourseCreateRequest
): Promise<HandlerResult<InstructorCourseResponse, CourseServiceError, unknown>> => {
  const { data: profile } = await client
    .from(PROFILES_TABLE)
    .select('id, role')
    .eq('id', instructorId)
    .eq('role', 'instructor')
    .maybeSingle();

  if (!profile) {
    return failure(403, courseErrorCodes.unauthorized, '강사 권한이 없습니다');
  }

  const { data: course, error } = await client
    .from(COURSES_TABLE)
    .insert({
      instructor_id: instructorId,
      title: data.title,
      description: data.description,
      category: data.category,
      difficulty: data.difficulty,
      curriculum: data.curriculum,
      status: data.status ?? 'draft',
    })
    .select()
    .single();

  if (error) {
    return failure(500, courseErrorCodes.createFailed, error.message);
  }

  const row = course as Record<string, unknown>;

  const mapped: InstructorCourseResponse = {
    id: String(row.id),
    instructorId: String(row.instructor_id),
    title: String(row.title),
    description: row.description as string | null,
    category: String(row.category),
    difficulty: String(row.difficulty),
    curriculum: row.curriculum as string | null,
    status: row.status as 'draft' | 'published' | 'archived',
    enrollmentCount: 0,
    averageRating: 0,
    totalRatings: 0,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };

  return success(mapped);
};

export const updateCourse = async (
  client: SupabaseClient,
  courseId: string,
  instructorId: string,
  data: CourseUpdateRequest
): Promise<HandlerResult<InstructorCourseResponse, CourseServiceError, unknown>> => {
  const { data: course } = await client
    .from(COURSES_TABLE)
    .select('instructor_id')
    .eq('id', courseId)
    .maybeSingle();

  if (!course) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  if (course.instructor_id !== instructorId) {
    return failure(403, courseErrorCodes.unauthorized, '권한이 없습니다');
  }

  const { data: updated, error } = await client
    .from(COURSES_TABLE)
    .update({
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.category !== undefined && { category: data.category }),
      ...(data.difficulty !== undefined && { difficulty: data.difficulty }),
      ...(data.curriculum !== undefined && { curriculum: data.curriculum }),
    })
    .eq('id', courseId)
    .select(
      `
      id,
      instructor_id,
      title,
      description,
      category,
      difficulty,
      curriculum,
      status,
      created_at,
      updated_at,
      enrollments(count)
    `
    )
    .single();

  if (error) {
    return failure(500, courseErrorCodes.updateFailed, error.message);
  }

  const row = updated as Record<string, unknown>;

  const mapped: InstructorCourseResponse = {
    id: String(row.id),
    instructorId: String(row.instructor_id),
    title: String(row.title),
    description: row.description as string | null,
    category: String(row.category),
    difficulty: String(row.difficulty),
    curriculum: row.curriculum as string | null,
    status: row.status as 'draft' | 'published' | 'archived',
    enrollmentCount: ((row.enrollments as { count: number }[] | null)?.[0]?.count) ?? 0,
    averageRating: 0,
    totalRatings: 0,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };

  return success(mapped);
};

export const publishCourse = async (
  client: SupabaseClient,
  courseId: string,
  instructorId: string
): Promise<HandlerResult<void, CourseServiceError, unknown>> => {
  const { data: course } = await client
    .from(COURSES_TABLE)
    .select('instructor_id, status')
    .eq('id', courseId)
    .maybeSingle();

  if (!course) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  if (course.instructor_id !== instructorId) {
    return failure(403, courseErrorCodes.unauthorized, '권한이 없습니다');
  }

  if (course.status !== 'draft') {
    return failure(400, courseErrorCodes.publishFailed, 'draft 상태만 게시할 수 있습니다');
  }

  const { error } = await client
    .from(COURSES_TABLE)
    .update({ status: 'published' })
    .eq('id', courseId);

  if (error) {
    return failure(500, courseErrorCodes.publishFailed, error.message);
  }

  return success(undefined);
};

export const archiveCourse = async (
  client: SupabaseClient,
  courseId: string,
  instructorId: string
): Promise<HandlerResult<void, CourseServiceError, unknown>> => {
  const { data: course } = await client
    .from(COURSES_TABLE)
    .select('instructor_id, status')
    .eq('id', courseId)
    .maybeSingle();

  if (!course) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  if (course.instructor_id !== instructorId) {
    return failure(403, courseErrorCodes.unauthorized, '권한이 없습니다');
  }

  if (course.status !== 'published') {
    return failure(400, courseErrorCodes.archiveFailed, 'published 상태만 보관할 수 있습니다');
  }

  const { error } = await client
    .from(COURSES_TABLE)
    .update({ status: 'archived' })
    .eq('id', courseId);

  if (error) {
    return failure(500, courseErrorCodes.archiveFailed, error.message);
  }

  return success(undefined);
};

export const deleteCourse = async (
  client: SupabaseClient,
  courseId: string,
  instructorId: string
): Promise<HandlerResult<void, CourseServiceError, unknown>> => {
  const { data: course } = await client
    .from(COURSES_TABLE)
    .select('instructor_id, status')
    .eq('id', courseId)
    .maybeSingle();

  if (!course) {
    return failure(404, courseErrorCodes.notFound, '코스를 찾을 수 없습니다');
  }

  if (course.instructor_id !== instructorId) {
    return failure(403, courseErrorCodes.unauthorized, '권한이 없습니다');
  }

  if (course.status !== 'draft') {
    return failure(
      400,
      courseErrorCodes.deleteFailed,
      'draft 상태만 삭제할 수 있습니다'
    );
  }

  const { error } = await client.from(COURSES_TABLE).delete().eq('id', courseId);

  if (error) {
    return failure(500, courseErrorCodes.deleteFailed, error.message);
  }

  return success(undefined);
};
