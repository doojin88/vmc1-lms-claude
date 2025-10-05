import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { respond, failure } from '@/backend/http/response';
import { CourseQuerySchema, CourseParamsSchema } from './schema';
import { getPublishedCourses, getCourseById, getMyCourses } from './service';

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
    const userId = c.var.userId;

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
};
