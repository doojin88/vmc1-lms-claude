import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { AssignmentResponse } from '../lib/dto';

interface UseCloseAssignmentParams {
  courseId: string;
}

export const useCloseAssignment = ({ courseId }: UseCloseAssignmentParams) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (assignmentId: string) => {
      const response = await apiClient.put<AssignmentResponse>(
        `/instructor/assignments/${assignmentId}/close`
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['instructor', 'assignments', courseId],
      });
    },
  });
};
