'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { CourseListResponseSchema } from '../backend/schema';

export const useMyCourses = () => {
  return useQuery({
    queryKey: ['my-courses'],
    queryFn: async () => {
      const { data } = await apiClient.get('/api/my-courses');
      return CourseListResponseSchema.parse(data);
    },
    staleTime: 5 * 60 * 1000,
  });
};
