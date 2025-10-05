import { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { respond, failure } from '@/backend/http/response';
import { SubmissionRequestSchema } from './schema';
import { submitAssignment, getMySubmission } from './service';

export const registerSubmissionRoutes = (app: Hono<AppEnv>) => {
  // POST /api/submissions - 과제 제출
  app.post('/submissions', async (c) => {
    const userId = c.get('userId');
    if (!userId) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } },
        401
      );
    }

    const body = await c.req.json();
    const parsed = SubmissionRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(
          400,
          'INVALID_SUBMISSION_REQUEST',
          'Invalid request data',
          parsed.error.format()
        )
      );
    }

    const supabase = c.get('supabase');
    const result = await submitAssignment(supabase, userId, parsed.data);

    return respond(c, result);
  });

  // GET /api/submissions/my/:assignmentId - 내 제출물 조회
  app.get('/submissions/my/:assignmentId', async (c) => {
    const userId = c.get('userId');
    if (!userId) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } },
        401
      );
    }

    const assignmentId = c.req.param('assignmentId');
    const supabase = c.get('supabase');
    const result = await getMySubmission(supabase, userId, assignmentId);

    return respond(c, result);
  });
};
