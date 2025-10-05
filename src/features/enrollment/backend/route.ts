import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { respond, failure } from '@/backend/http/response';
import { EnrollmentRequestSchema } from './schema';
import { enrollCourse } from './service';

const getSupabase = (c: AppEnv['Variables']) => {
  const supabase = c.supabase;
  if (!supabase) {
    throw new Error('Supabase client is not initialized');
  }
  return supabase;
};

export const registerEnrollmentRoutes = (app: Hono<AppEnv>) => {
  app.post('/enrollments', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId || !userRole) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } },
        401
      );
    }

    const body = await c.req.json();
    const parsed = EnrollmentRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(
          400,
          'INVALID_ENROLLMENT_REQUEST',
          'Invalid request data',
          parsed.error.format()
        )
      );
    }

    const supabase = getSupabase(c.var);
    const result = await enrollCourse(supabase, userId, userRole, parsed.data.courseId);

    return respond(c, result);
  });
};
