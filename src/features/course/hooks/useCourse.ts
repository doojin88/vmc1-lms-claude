'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { CourseResponseSchema } from '../backend/schema';

export const useCourse = (courseId: string) => {
  return useQuery({
    queryKey: ['course', courseId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/api/courses/${courseId}`);
      return CourseResponseSchema.parse(data);
    },
    enabled: Boolean(courseId),
    staleTime: 5 * 60 * 1000,
  });
};
