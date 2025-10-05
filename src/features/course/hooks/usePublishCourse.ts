import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';

export const usePublishCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (courseId: string) => {
      await apiClient.put(`/instructor/courses/${courseId}/publish`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['instructor', 'courses'],
      });
    },
  });
};
