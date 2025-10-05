'use client';

import { format, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GradingForm } from './GradingForm';
import type { SubmissionWithStudent } from '../lib/dto';

interface SubmissionDetailModalProps {
  submission: SubmissionWithStudent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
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

export const SubmissionDetailModal = ({
  submission,
  open,
  onOpenChange,
}: SubmissionDetailModalProps) => {
  if (!submission) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{submission.userName}님의 제출물</span>
            {submission.isLate && (
              <Badge variant="outline" className="text-orange-600">
                늦은 제출
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            제출일:{' '}
            {format(parseISO(submission.submittedAt), 'PPP p', { locale: ko })}
            {' • '}
            <Badge variant={getStatusVariant(submission.status)}>
              {getStatusLabel(submission.status)}
            </Badge>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>제출 내용</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap">{submission.contentText}</p>
              {submission.contentLink && (
                <div className="mt-4">
                  <p className="text-sm font-medium mb-1">첨부 링크:</p>
                  <a
                    href={submission.contentLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline break-all"
                  >
                    {submission.contentLink}
                  </a>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>채점</CardTitle>
            </CardHeader>
            <CardContent>
              <GradingForm
                submissionId={submission.id}
                assignmentId={submission.assignmentId}
                currentScore={submission.score}
                currentFeedback={submission.feedback}
                onSuccess={() => onOpenChange(false)}
              />
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
};
