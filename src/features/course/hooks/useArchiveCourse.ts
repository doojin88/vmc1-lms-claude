import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';

export const useArchiveCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (courseId: string) => {
      await apiClient.put(`/instructor/courses/${courseId}/archive`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['instructor', 'courses'],
      });
    },
  });
};
