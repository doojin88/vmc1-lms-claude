import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';

export const useDeleteCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (courseId: string) => {
      await apiClient.delete(`/instructor/courses/${courseId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['instructor', 'courses'],
      });
    },
  });
};
