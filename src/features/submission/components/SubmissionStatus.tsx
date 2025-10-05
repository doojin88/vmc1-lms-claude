'use client';

import { format, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import type { SubmissionResponse } from '../backend/schema';
import type { AssignmentDetailResponse } from '@/features/assignment/backend/schema';

interface SubmissionStatusProps {
  submission: SubmissionResponse | null;
  assignment: AssignmentDetailResponse['assignment'];
}

export const SubmissionStatus = ({
  submission,
  assignment,
}: SubmissionStatusProps) => {
  if (!submission) {
    return (
      <div className="p-4 bg-gray-100 rounded">
        <p className="font-medium">미제출</p>
        <p className="text-sm text-gray-600">아직 제출하지 않았습니다</p>
      </div>
    );
  }

  const statusConfig = {
    submitted: { label: '제출 완료', bgColor: 'bg-blue-50', badgeVariant: 'default' as const },
    graded: { label: '채점 완료', bgColor: 'bg-green-50', badgeVariant: 'default' as const },
    resubmission_required: {
      label: '재제출 요청',
      bgColor: 'bg-orange-50',
      badgeVariant: 'destructive' as const,
    },
  };

  const config = statusConfig[submission.status];

  return (
    <div className="space-y-4">
      <div className={`p-4 ${config.bgColor} rounded`}>
        <div className="flex items-center gap-2">
          <Badge variant={config.badgeVariant}>{config.label}</Badge>
          {submission.isLate && (
            <Badge variant="destructive">지각 제출</Badge>
          )}
        </div>
        <p className="text-sm mt-2">
          제출 일시:{' '}
          {format(parseISO(submission.submittedAt), 'PPP p', { locale: ko })}
        </p>
      </div>

      {submission.status === 'graded' && submission.score !== null && (
        <div className="p-4 border rounded">
          <p className="font-medium">점수: {submission.score}점</p>
          {submission.feedback && (
            <>
              <p className="text-sm text-gray-600 mt-2">피드백:</p>
              <p className="mt-1 whitespace-pre-wrap">{submission.feedback}</p>
            </>
          )}
        </div>
      )}

      {submission.status === 'resubmission_required' && (
        <div className="p-4 bg-orange-50 rounded">
          <p className="font-medium text-orange-800">재제출 요청</p>
          {submission.feedback && (
            <>
              <p className="text-sm mt-2 text-orange-700">피드백:</p>
              <p className="mt-1 whitespace-pre-wrap text-orange-900">
                {submission.feedback}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
};
