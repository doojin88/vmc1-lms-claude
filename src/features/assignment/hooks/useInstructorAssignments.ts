import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { AssignmentResponse } from '../lib/dto';

export const useInstructorAssignments = (courseId: string | undefined) => {
  return useQuery({
    queryKey: ['instructor', 'assignments', courseId],
    queryFn: async () => {
      if (!courseId) {
        throw new Error('Course ID is required');
      }

      const response = await apiClient.get<AssignmentResponse[]>(
        `/instructor/assignments?courseId=${courseId}`
      );
      return response.data;
    },
    enabled: !!courseId,
  });
};
