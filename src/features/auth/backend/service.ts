import type { SupabaseClient } from '@supabase/supabase-js';
import {
  failure,
  success,
  type HandlerResult,
} from '@/backend/http/response';
import type { SignupRequest, SignupResponse } from './schema';
import { authErrorCodes, type AuthServiceError } from './error';

export const createUser = async (
  client: SupabaseClient,
  request: SignupRequest,
): Promise<HandlerResult<SignupResponse, AuthServiceError, unknown>> => {
  // 1. Supabase Auth 계정 생성
  const { data: authData, error: authError } = await client.auth.signUp({
    email: request.email,
    password: request.password,
  });

  if (authError) {
    if (authError.message.includes('already registered')) {
      return failure(
        409,
        authErrorCodes.emailExists,
        '이미 사용 중인 이메일입니다',
      );
    }
    return failure(500, authErrorCodes.authFailed, authError.message);
  }

  if (!authData.user) {
    return failure(
      500,
      authErrorCodes.authFailed,
      '사용자 생성에 실패했습니다',
    );
  }

  const userId = authData.user.id;

  // 2. profiles 테이블 생성
  const { error: profileError } = await client.from('profiles').insert({
    id: userId,
    role: request.role,
    name: request.name,
    phone: request.phone,
  });

  if (profileError) {
    return failure(
      500,
      authErrorCodes.profileCreationFailed,
      profileError.message,
    );
  }

  // 3. terms_agreements 테이블 생성
  const { error: termsError } = await client.from('terms_agreements').insert({
    user_id: userId,
    agreed_at: new Date().toISOString(),
  });

  if (termsError) {
    return failure(
      500,
      authErrorCodes.termsAgreementFailed,
      termsError.message,
    );
  }

  // 4. JWT 토큰 발급
  if (!authData.session) {
    return failure(
      500,
      authErrorCodes.authFailed,
      '세션 생성에 실패했습니다',
    );
  }

  const token = authData.session.access_token;

  return success({
    token,
    role: request.role,
    userId,
  });
};
