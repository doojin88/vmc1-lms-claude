import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { AssignmentResponse } from '../lib/dto';

interface UsePublishAssignmentParams {
  courseId: string;
}

export const usePublishAssignment = ({ courseId }: UsePublishAssignmentParams) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (assignmentId: string) => {
      const response = await apiClient.put<AssignmentResponse>(
        `/instructor/assignments/${assignmentId}/publish`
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
