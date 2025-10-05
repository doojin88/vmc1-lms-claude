'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import {
  SubmissionRequestSchema,
  SubmissionResponseSchema,
  type SubmissionRequest,
} from '../backend/schema';

export const useSubmission = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: SubmissionRequest) => {
      const validated = SubmissionRequestSchema.parse(data);
      const { data: response } = await apiClient.post(
        '/api/submissions',
        validated
      );
      return SubmissionResponseSchema.parse(response);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['submission', data.assignmentId],
      });
      queryClient.invalidateQueries({
        queryKey: ['assignment-detail', data.assignmentId],
      });
    },
  });
};
