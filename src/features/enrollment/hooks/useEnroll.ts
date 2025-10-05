'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { apiClient, extractApiErrorMessage } from '@/lib/remote/api-client';
import { EnrollmentResponseSchema } from '../backend/schema';

export const useEnroll = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (courseId: string) => {
      const { data } = await apiClient.post('/enrollments', { courseId });
      return EnrollmentResponseSchema.parse(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
    },
    onError: (error) => {
      const message = extractApiErrorMessage(error, '수강신청에 실패했습니다');
      throw new Error(message);
    },
  });
};
