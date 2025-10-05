import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { CourseUpdateRequest, InstructorCourseResponse } from '../lib/dto';

export const useUpdateCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      courseId,
      data,
    }: {
      courseId: string;
      data: CourseUpdateRequest;
    }) => {
      const response = await apiClient.put<InstructorCourseResponse>(
        `/instructor/courses/${courseId}`,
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
