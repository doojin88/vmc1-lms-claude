'use client';

import { format, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { SubmissionWithStudent } from '../lib/dto';

interface SubmissionListItemProps {
  submission: SubmissionWithStudent;
  onClick: () => void;
}

const getStatusLabel = (status: string) => {
  switch (status) {
    case 'submitted':
      return '제출 완료';
    case 'graded':
      return '채점 완료';
    case 'resubmission_required':
      return '재제출 요청';
    default:
      return status;
  }
};

const getStatusVariant = (
  status: string
): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status) {
    case 'submitted':
      return 'default';
    case 'graded':
      return 'secondary';
    case 'resubmission_required':
      return 'destructive';
    default:
      return 'outline';
  }
};

export const SubmissionListItem = ({
  submission,
  onClick,
}: SubmissionListItemProps) => {
  return (
    <Card
      className="cursor-pointer hover:bg-gray-50 transition-colors"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-medium">{submission.userName}</h3>
              {submission.isLate && (
                <Badge variant="outline" className="text-orange-600">
                  늦은 제출
                </Badge>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-1">
              제출일:{' '}
              {format(parseISO(submission.submittedAt), 'PPP p', { locale: ko })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {submission.score !== null && (
              <div className="text-right">
                <p className="text-2xl font-bold">{submission.score}</p>
                <p className="text-xs text-gray-500">점</p>
              </div>
            )}
            <Badge variant={getStatusVariant(submission.status)}>
              {getStatusLabel(submission.status)}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
