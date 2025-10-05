import { Hono } from 'hono';
import { errorBoundary } from '@/backend/middleware/error';
import { withAppContext } from '@/backend/middleware/context';
import { withSupabase } from '@/backend/middleware/supabase';
import { withAuth } from '@/backend/middleware/auth';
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

  const app = new Hono<AppEnv>().basePath('/api');

  app.use('*', errorBoundary());
  app.use('*', withAppContext());
  app.use('*', withSupabase());
  app.use('*', withAuth());

  registerExampleRoutes(app);
  registerAuthRoutes(app);
  registerCourseRoutes(app);
  registerEnrollmentRoutes(app);
  registerAssignmentRoutes(app);
  registerSubmissionRoutes(app);
  registerGradingRoutes(app);
  registerGradesRoutes(app);

  app.get('/', (c) => {
    return c.json({ message: 'Hono API is running' });
  });

  app.notFound((c) => {
    console.log('404 - Path not found:', c.req.path);
    return c.json({ error: 'Not Found', path: c.req.path }, 404);
  });

  singletonApp = app;

  return app;
};
