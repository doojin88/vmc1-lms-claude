import { createMiddleware } from 'hono/factory';
import {
  contextKeys,
  type AppEnv,
} from '@/backend/hono/context';

export const withAuth = () =>
  createMiddleware<AppEnv>(async (c, next) => {
    const supabase = c.get(contextKeys.supabase);

    if (!supabase) {
      await next();
      return;
    }

    try {
      // Authorization 헤더에서 JWT 토큰 추출
      const authHeader = c.req.header('Authorization');

      if (!authHeader?.startsWith('Bearer ')) {
        await next();
        return;
      }

      const token = authHeader.substring(7);

      // Supabase로 토큰 검증 및 사용자 정보 가져오기
      const { data: { user }, error } = await supabase.auth.getUser(token);

      if (error || !user) {
        await next();
        return;
      }

      // profiles 테이블에서 role 정보 조회
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single<{ role: 'learner' | 'instructor' }>();

      // userId와 userRole을 컨텍스트에 설정
      c.set(contextKeys.userId, user.id);
      c.set(contextKeys.userRole, profile?.role);

    } catch (error) {
      console.error('🔐 Auth middleware: Unexpected error', error);
    }

    await next();
  });
