'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { SubmissionResponseSchema } from '../backend/schema';

export const useMySubmission = (assignmentId: string) => {
  return useQuery({
    queryKey: ['submission', assignmentId],
    queryFn: async () => {
      const { data } = await apiClient.get(
        `/api/submissions/my/${assignmentId}`
      );
      return data ? SubmissionResponseSchema.parse(data) : null;
    },
    enabled: Boolean(assignmentId),
    staleTime: 30 * 1000,
  });
};
