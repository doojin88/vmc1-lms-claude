import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { GradeSubmissionRequest } from '../lib/dto';
import type { SubmissionResponse } from '@/features/submission/backend/schema';

interface UseGradingParams {
  submissionId: string;
  assignmentId: string;
}

export const useGrading = ({ submissionId, assignmentId }: UseGradingParams) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: GradeSubmissionRequest) => {
      const response = await apiClient.put<SubmissionResponse>(
        `/grading/submissions/${submissionId}/grade`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['grading', 'submissions', assignmentId],
      });
    },
  });
};
