import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { SubmissionWithStudent } from '../lib/dto';

export const useSubmissions = (assignmentId: string | undefined) => {
  return useQuery({
    queryKey: ['grading', 'submissions', assignmentId],
    queryFn: async () => {
      if (!assignmentId) {
        throw new Error('Assignment ID is required');
      }

      const response = await apiClient.get<SubmissionWithStudent[]>(
        `/grading/assignments/${assignmentId}/submissions`
      );
      return response.data;
    },
    enabled: !!assignmentId,
  });
};
