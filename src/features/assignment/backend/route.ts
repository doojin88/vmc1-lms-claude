import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { respond, failure } from '@/backend/http/response';
import {
  AssignmentParamsSchema,
  CourseAssignmentsParamsSchema,
  AssignmentCreateRequestSchema,
  AssignmentUpdateRequestSchema,
  AssignmentQuerySchema,
} from './schema';
import {
  getAssignmentDetail,
  getCourseAssignments,
  getInstructorCourseAssignments,
  createAssignment,
  updateAssignment,
  publishAssignment,
  closeAssignment,
} from './service';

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

  // UC-006: 강사용 과제 관리 엔드포인트

  // GET /instructor/assignments?courseId=:id - 강사용 과제 목록
  app.get('/instructor/assignments', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const query = c.req.query();
    const parsed = AssignmentQuerySchema.safeParse(query);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_QUERY', 'Invalid query', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await getInstructorCourseAssignments(
      supabase,
      userId,
      parsed.data.courseId
    );

    return respond(c, result);
  });

  // POST /instructor/assignments - 과제 생성
  app.post('/instructor/assignments', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const body = await c.req.json();
    const parsed = AssignmentCreateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_REQUEST', 'Invalid request', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await createAssignment(supabase, userId, parsed.data);

    return respond(c, result);
  });

  // PUT /instructor/assignments/:id - 과제 수정
  app.put('/instructor/assignments/:id', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const assignmentId = c.req.param('id');
    const body = await c.req.json();
    const parsed = AssignmentUpdateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_REQUEST', 'Invalid request', parsed.error.format())
      );
    }

    const supabase = getSupabase(c.var);
    const result = await updateAssignment(
      supabase,
      userId,
      assignmentId,
      parsed.data
    );

    return respond(c, result);
  });

  // PUT /instructor/assignments/:id/publish - 과제 게시
  app.put('/instructor/assignments/:id/publish', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const assignmentId = c.req.param('id');
    const supabase = getSupabase(c.var);
    const result = await publishAssignment(supabase, userId, assignmentId);

    return respond(c, result);
  });

  // PUT /instructor/assignments/:id/close - 과제 마감
  app.put('/instructor/assignments/:id/close', async (c) => {
    const userId = c.var.userId;
    const userRole = c.var.userRole;

    if (!userId || userRole !== 'instructor') {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '강사 권한이 필요합니다' } },
        403
      );
    }

    const assignmentId = c.req.param('id');
    const supabase = getSupabase(c.var);
    const result = await closeAssignment(supabase, userId, assignmentId);

    return respond(c, result);
  });
};
