'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { apiClient, extractApiErrorMessage } from '@/lib/remote/api-client';
import {
  SignupResponseSchema,
  type SignupRequest,
} from '../backend/schema';
import { REDIRECT_PATHS } from '../constants';

export const useSignup = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: SignupRequest) => {
      const { data: response } = await apiClient.post('/api/auth/signup', data);
      return SignupResponseSchema.parse(response);
    },
    onSuccess: (data) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', data.token);
      }
      router.push(REDIRECT_PATHS[data.role]);
    },
    onError: (error) => {
      const message = extractApiErrorMessage(error, '회원가입에 실패했습니다');
      throw new Error(message);
    },
  });
};
