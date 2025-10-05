'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { AssignmentDetailResponseSchema } from '../backend/schema';

export const useAssignmentDetail = (assignmentId: string) => {
  return useQuery({
    queryKey: ['assignment-detail', assignmentId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/api/assignments/${assignmentId}`);
      return AssignmentDetailResponseSchema.parse(data);
    },
    enabled: Boolean(assignmentId),
    staleTime: 5 * 60 * 1000,
  });
};
