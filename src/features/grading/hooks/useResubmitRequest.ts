import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { ResubmitRequest } from '../lib/dto';
import type { SubmissionResponse } from '@/features/submission/backend/schema';

interface UseResubmitRequestParams {
  submissionId: string;
  assignmentId: string;
}

export const useResubmitRequest = ({
  submissionId,
  assignmentId,
}: UseResubmitRequestParams) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: ResubmitRequest) => {
      const response = await apiClient.put<SubmissionResponse>(
        `/grading/submissions/${submissionId}/request-resubmit`,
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
