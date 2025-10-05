import { Hono } from 'hono';
import { errorBoundary } from '@/backend/middleware/error';
import { withAppContext } from '@/backend/middleware/context';
import { withSupabase } from '@/backend/middleware/supabase';
import { registerExampleRoutes } from '@/features/example/backend/route';
import { registerAuthRoutes } from '@/features/auth/backend/route';
import { registerCourseRoutes } from '@/features/course/backend/route';
import { registerEnrollmentRoutes } from '@/features/enrollment/backend/route';
import { registerAssignmentRoutes } from '@/features/assignment/backend/route';
import { registerSubmissionRoutes } from '@/features/submission/backend/route';
import { registerGradingRoutes } from '@/features/grading/backend/route';
import { registerGradesRoutes } from '@/features/grades/backend/route';
import type { AppEnv } from '@/backend/hono/context';

let singletonApp: Hono<AppEnv> | null = null;

export const createHonoApp = () => {
  if (singletonApp) {
    return singletonApp;
  }

  const app = new Hono<AppEnv>();

  app.use('*', errorBoundary());
  app.use('*', withAppContext());
  app.use('*', withSupabase());

  registerExampleRoutes(app);
  registerAuthRoutes(app);
  registerCourseRoutes(app);
  registerEnrollmentRoutes(app);
  registerAssignmentRoutes(app);
  registerSubmissionRoutes(app);
  registerGradingRoutes(app);
  registerGradesRoutes(app);

  singletonApp = app;

  return app;
};
