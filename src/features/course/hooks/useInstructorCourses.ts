import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { InstructorCourseResponse } from '../lib/dto';

export const useInstructorCourses = () => {
  return useQuery({
    queryKey: ['instructor', 'courses'],
    queryFn: async () => {
      const response = await apiClient.get<InstructorCourseResponse[]>(
        '/instructor/courses'
      );
      return response.data;
    },
  });
};
