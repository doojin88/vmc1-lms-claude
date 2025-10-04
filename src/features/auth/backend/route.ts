import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { respond, failure } from '@/backend/http/response';
import { SignupRequestSchema } from './schema';
import { createUser } from './service';

export const registerAuthRoutes = (app: Hono<AppEnv>) => {
  app.post('/auth/signup', async (c) => {
    const body = await c.req.json();
    const parsed = SignupRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(
          400,
          'INVALID_SIGNUP_REQUEST',
          'Invalid request data',
          parsed.error.format(),
        ),
      );
    }

    const supabase = c.get('supabase');
    const result = await createUser(supabase, parsed.data);

    return respond(c, result);
  });
};
