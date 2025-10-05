import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { respond } from '@/backend/http/response';
import {
  getAssignmentSubmissions,
  gradeSubmission,
  requestResubmit,
} from './service';
import {
  GradeSubmissionRequestSchema,
  ResubmitRequestSchema,
} from './schema';

export const registerGradingRoutes = (app: Hono<AppEnv>) => {
  // GET /api/grading/assignments/:assignmentId/submissions - 제출물 목록 조회
  app.get('/grading/assignments/:assignmentId/submissions', async (c) => {
    const supabase = c.get('supabase');
    const userId = c.get('userId');
    const userRole = c.get('userRole');
    const assignmentId = c.req.param('assignmentId');

    if (userRole !== 'instructor') {
      return c.json(
        { error: 'GRADING_UNAUTHORIZED', message: '권한이 없습니다' },
        403
      );
    }

    const result = await getAssignmentSubmissions(
      supabase,
      userId,
      assignmentId
    );
    return respond(c, result);
  });

  // PUT /api/grading/submissions/:submissionId/grade - 채점
  app.put('/grading/submissions/:submissionId/grade', async (c) => {
    const supabase = c.get('supabase');
    const userId = c.get('userId');
    const userRole = c.get('userRole');
    const submissionId = c.req.param('submissionId');

    if (userRole !== 'instructor') {
      return c.json(
        { error: 'GRADING_UNAUTHORIZED', message: '권한이 없습니다' },
        403
      );
    }

    const body = await c.req.json();
    const parsed = GradeSubmissionRequestSchema.safeParse(body);

    if (!parsed.success) {
      return c.json(
        {
          error: 'GRADING_VALIDATION_ERROR',
          message: '입력값이 올바르지 않습니다',
          details: parsed.error.errors,
        },
        400
      );
    }

    const result = await gradeSubmission(
      supabase,
      userId,
      submissionId,
      parsed.data
    );
    return respond(c, result);
  });

  // PUT /api/grading/submissions/:submissionId/request-resubmit - 재제출 요청
  app.put(
    '/grading/submissions/:submissionId/request-resubmit',
    async (c) => {
      const supabase = c.get('supabase');
      const userId = c.get('userId');
      const userRole = c.get('userRole');
      const submissionId = c.req.param('submissionId');

      if (userRole !== 'instructor') {
        return c.json(
          { error: 'GRADING_UNAUTHORIZED', message: '권한이 없습니다' },
          403
        );
      }

      const body = await c.req.json();
      const parsed = ResubmitRequestSchema.safeParse(body);

      if (!parsed.success) {
        return c.json(
          {
            error: 'GRADING_VALIDATION_ERROR',
            message: '입력값이 올바르지 않습니다',
            details: parsed.error.errors,
          },
          400
        );
      }

      const result = await requestResubmit(
        supabase,
        userId,
        submissionId,
        parsed.data
      );
      return respond(c, result);
    }
  );
};
