import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { CourseCreateRequest, InstructorCourseResponse } from '../lib/dto';

export const useCreateCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CourseCreateRequest) => {
      const response = await apiClient.post<InstructorCourseResponse>(
        '/instructor/courses',
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['instructor', 'courses'],
      });
    },
  });
};
