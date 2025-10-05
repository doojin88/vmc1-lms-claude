import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { respond, failure } from '@/backend/http/response';
import { SignupRequestSchema } from './schema';
import { createUser } from './service';

export const registerAuthRoutes = (app: Hono<AppEnv>) => {
  app.post('/auth/signup', async (c) => {
    try {
      console.log('📝 Signup request received');
      const body = await c.req.json();
      console.log('📦 Request body:', JSON.stringify(body, null, 2));

      const parsed = SignupRequestSchema.safeParse(body);

      if (!parsed.success) {
        console.log('❌ Validation failed:', parsed.error.format());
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

      console.log('✅ Validation passed');
      const supabase = c.get('supabase');
      console.log('🔌 Supabase client:', !!supabase);

      const result = await createUser(supabase, parsed.data);
      console.log('📊 Service result:', result.ok ? 'success' : 'failure');

      return respond(c, result);
    } catch (error) {
      console.error('💥 Unexpected error in signup route:', error);
      throw error;
    }
  });
};
