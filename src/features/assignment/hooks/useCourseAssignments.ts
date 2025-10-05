'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { CourseAssignmentsResponseSchema } from '../backend/schema';

export const useCourseAssignments = (courseId: string) => {
  return useQuery({
    queryKey: ['course-assignments', courseId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/api/courses/${courseId}/assignments`);
      return CourseAssignmentsResponseSchema.parse(data);
    },
    enabled: Boolean(courseId),
    staleTime: 5 * 60 * 1000,
  });
};
