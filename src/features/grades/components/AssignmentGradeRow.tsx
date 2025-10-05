'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import type { AssignmentGrade } from '../backend/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FeedbackModal } from './FeedbackModal';

interface AssignmentGradeRowProps {
  grade: AssignmentGrade;
}

export function AssignmentGradeRow({ grade }: AssignmentGradeRowProps) {
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const statusConfig = {
    not_submitted: { label: '미제출', variant: 'secondary' as const },
    submitted: { label: '제출 완료', variant: 'default' as const },
    late: { label: '지각 제출', variant: 'destructive' as const },
    graded: { label: '채점 완료', variant: 'default' as const },
    resubmission_required: { label: '재제출 요청', variant: 'destructive' as const },
  };

  const config = statusConfig[grade.submissionStatus];

  return (
    <>
      <div className="flex items-center justify-between p-3 border rounded hover:bg-gray-50">
        <div className="flex-1">
          <p className="font-medium">{grade.assignmentTitle}</p>
          <p className="text-sm text-gray-500">
            비중: {grade.weight}% | 마감: {format(parseISO(grade.dueDate), 'PPP', { locale: ko })}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant={config.variant}>{config.label}</Badge>

          {grade.score !== null && (
            <p className="font-bold text-lg">{grade.score}점</p>
          )}

          {grade.feedback && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setFeedbackOpen(true)}
            >
              피드백 보기
            </Button>
          )}
        </div>
      </div>

      {feedbackOpen && (
        <FeedbackModal
          assignment={grade}
          open={feedbackOpen}
          onClose={() => setFeedbackOpen(false)}
        />
      )}
    </>
  );
}
