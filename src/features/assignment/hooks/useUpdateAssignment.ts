import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { AssignmentUpdateRequest, AssignmentResponse } from '../lib/dto';

interface UseUpdateAssignmentParams {
  assignmentId: string;
  courseId: string;
}

export const useUpdateAssignment = ({
  assignmentId,
  courseId,
}: UseUpdateAssignmentParams) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: AssignmentUpdateRequest) => {
      const response = await apiClient.put<AssignmentResponse>(
        `/instructor/assignments/${assignmentId}`,
        data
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
