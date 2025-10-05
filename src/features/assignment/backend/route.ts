import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { respond, failure } from '@/backend/http/response';
import {
  AssignmentParamsSchema,
  CourseAssignmentsParamsSchema,
} from './schema';
import { getAssignmentDetail, getCourseAssignments } from './service';

const getSupabase = (c: AppEnv['Variables']) => {
  const supabase = c.supabase;
  if (!supabase) {
    throw new Error('Supabase client is not initialized');
  }
  return supabase;
};

export const registerAssignmentRoutes = (app: Hono<AppEnv>) => {
  app.get('/assignments/:id', async (c) => {
    const userId = c.var.userId;

    if (!userId) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } },
        401
      );
    }

    const parsed = AssignmentParamsSchema.safeParse({ id: c.req.param('id') });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_ASSIGNMENT_ID', 'Invalid assignment id', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await getAssignmentDetail(supabase, userId, parsed.data.id);

    return respond(c, result);
  });

  app.get('/courses/:courseId/assignments', async (c) => {
    const userId = c.var.userId;

    if (!userId) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } },
        401
      );
    }

    const parsed = CourseAssignmentsParamsSchema.safeParse({
      courseId: c.req.param('courseId'),
    });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_COURSE_ID', 'Invalid course id', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await getCourseAssignments(supabase, userId, parsed.data.courseId);

    return respond(c, result);
  });
};
