import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { contextKeys } from '@/backend/hono/context';
import { respond, failure } from '@/backend/http/response';
import {
  CourseQuerySchema,
  CourseParamsSchema,
  CourseCreateRequestSchema,
  CourseUpdateRequestSchema,
} from './schema';
import {
  getPublishedCourses,
  getCourseById,
  getMyCourses,
  getInstructorCourses,
  createCourse,
  updateCourse,
  publishCourse,
  archiveCourse,
  deleteCourse,
} from './service';

const getSupabase = (c: AppEnv['Variables']) => {
  const supabase = c.supabase;
  if (!supabase) {
    throw new Error('Supabase client is not initialized');
  }
  return supabase;
};

export const registerCourseRoutes = (app: Hono<AppEnv>) => {
  app.get('/courses', async (c) => {
    const query = c.req.query();
    const parsed = CourseQuerySchema.safeParse({
      q: query.q,
      category: query.category
        ? Array.isArray(query.category)
          ? query.category
          : [query.category]
        : undefined,
      difficulty: query.difficulty
        ? Array.isArray(query.difficulty)
          ? query.difficulty
          : [query.difficulty]
        : undefined,
      sortBy: query.sortBy,
    });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_QUERY', 'Invalid query parameters', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await getPublishedCourses(supabase, parsed.data);

    return respond(c, result);
  });

  app.get('/courses/:id', async (c) => {
    const parsed = CourseParamsSchema.safeParse({ id: c.req.param('id') });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_COURSE_ID', 'Invalid course id', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await getCourseById(supabase, parsed.data.id);

    return respond(c, result);
  });

  app.get('/my-courses', async (c) => {
    const userId = c.get(contextKeys.userId);

    if (!userId) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } },
        401
      );
    }

    const supabase = getSupabase(c.var);
    const result = await getMyCourses(supabase, userId);

    return respond(c, result);
  });

  app.get('/instructor/courses', async (c) => {
    const userId = c.get(contextKeys.userId);
    const userRole = c.get(contextKeys.userRole);

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const supabase = getSupabase(c.var);
    const result = await getInstructorCourses(supabase, userId);

    return respond(c, result);
  });

  app.post('/instructor/courses', async (c) => {
    const userId = c.get(contextKeys.userId);
    const userRole = c.get(contextKeys.userRole);

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const body = await c.req.json();
    const parsed = CourseCreateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'VALIDATION_ERROR', '입력값이 올바르지 않습니다', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await createCourse(supabase, userId, parsed.data);

    return respond(c, result);
  });

  app.put('/instructor/courses/:id', async (c) => {
    const userId = c.get(contextKeys.userId);
    const userRole = c.get(contextKeys.userRole);

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const courseId = c.req.param('id');
    const body = await c.req.json();
    const parsed = CourseUpdateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'VALIDATION_ERROR', '입력값이 올바르지 않습니다', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await updateCourse(supabase, courseId, userId, parsed.data);

    return respond(c, result);
  });

  app.put('/instructor/courses/:id/publish', async (c) => {
    const userId = c.get(contextKeys.userId);
    const userRole = c.get(contextKeys.userRole);

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const courseId = c.req.param('id');
    const supabase = getSupabase(c.var);
    const result = await publishCourse(supabase, courseId, userId);

    return respond(c, result);
  });

  app.put('/instructor/courses/:id/archive', async (c) => {
    const userId = c.get(contextKeys.userId);
    const userRole = c.get(contextKeys.userRole);

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const courseId = c.req.param('id');
    const supabase = getSupabase(c.var);
    const result = await archiveCourse(supabase, courseId, userId);

    return respond(c, result);
  });

  app.delete('/instructor/courses/:id', async (c) => {
    const userId = c.get(contextKeys.userId);
    const userRole = c.get(contextKeys.userRole);

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const courseId = c.req.param('id');
    const supabase = getSupabase(c.var);
    const result = await deleteCourse(supabase, courseId, userId);

    return respond(c, result);
  });
};
