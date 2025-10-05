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
  console.log('🔐 Step 1: Creating auth user...');
  const { data: authData, error: authError } = await client.auth.signUp({
    email: request.email,
    password: request.password,
  });

  if (authError) {
    console.log('❌ Auth error:', authError.message);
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
    console.log('❌ No user data returned');
    return failure(
      500,
      authErrorCodes.authFailed,
      '사용자 생성에 실패했습니다',
    );
  }

  const userId = authData.user.id;
  console.log('✅ Auth user created:', userId);

  // 2. profiles 테이블 생성
  console.log('👤 Step 2: Creating profile...');
  const { error: profileError } = await client.from('profiles').insert({
    id: userId,
    role: request.role,
    name: request.name,
    phone: request.phone,
  });

  if (profileError) {
    console.log('❌ Profile error:', profileError.message);
    console.log('   Error details:', JSON.stringify(profileError, null, 2));
    return failure(
      500,
      authErrorCodes.profileCreationFailed,
      profileError.message,
    );
  }
  console.log('✅ Profile created');

  // 3. terms_agreements 테이블 생성
  console.log('📋 Step 3: Creating terms agreement...');
  const { error: termsError } = await client.from('terms_agreements').insert({
    user_id: userId,
    agreed_at: new Date().toISOString(),
  });

  if (termsError) {
    console.log('❌ Terms error:', termsError.message);
    console.log('   Error details:', JSON.stringify(termsError, null, 2));
    return failure(
      500,
      authErrorCodes.termsAgreementFailed,
      termsError.message,
    );
  }
  console.log('✅ Terms agreement created');

  // 4. JWT 토큰 발급
  console.log('🔑 Step 4: Checking session...');
  console.log('   Session exists:', !!authData.session);
  console.log('   Auth data:', JSON.stringify(authData, null, 2));

  if (!authData.session) {
    console.log('❌ No session created - email confirmation may be required');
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
