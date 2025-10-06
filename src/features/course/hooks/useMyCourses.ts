'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { CourseListResponseSchema } from '../backend/schema';

interface UseMyCoursesOptions {
  enabled?: boolean;
}

export const useMyCourses = (options?: UseMyCoursesOptions) => {
  return useQuery({
    queryKey: ['my-courses'],
    queryFn: async () => {
      const { data } = await apiClient.get('/my-courses');
      return CourseListResponseSchema.parse(data);
    },
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
};
