import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { respond } from '@/backend/http/response';
import { getMyGrades } from './service';

const getSupabase = (c: AppEnv['Variables']) => {
  const supabase = c.supabase;
  if (!supabase) {
    throw new Error('Supabase client is not initialized');
  }
  return supabase;
};

export const registerGradesRoutes = (app: Hono<AppEnv>) => {
  // GET /api/grades/my - 내 성적 조회
  app.get('/grades/my', async (c) => {
    const userId = c.get('userId');
    const userRole = c.get('userRole');

    if (!userId) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } },
        401
      );
    }

    if (userRole !== 'learner') {
      return c.json(
        {
          error: {
            code: 'FORBIDDEN',
            message: '학습자만 성적을 조회할 수 있습니다',
          },
        },
        403
      );
    }

    const supabase = getSupabase(c.var);
    const result = await getMyGrades(supabase, userId);

    return respond(c, result);
  });
};
