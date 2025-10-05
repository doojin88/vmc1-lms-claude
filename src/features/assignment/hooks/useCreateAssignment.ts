import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { AssignmentCreateRequest, AssignmentResponse } from '../lib/dto';

export const useCreateAssignment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: AssignmentCreateRequest) => {
      const response = await apiClient.post<AssignmentResponse>(
        '/instructor/assignments',
        data
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['instructor', 'assignments', data.courseId],
      });
    },
  });
};
