'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DeadlineIndicator } from './DeadlineIndicator';
import { AssignmentMetadataBadge } from './AssignmentMetadataBadge';
import { SubmissionStatusCard } from './SubmissionStatusCard';
import { SubmitButton } from './SubmitButton';
import type { AssignmentDetailResponse } from '../backend/schema';

interface AssignmentDetailCardProps {
  assignment: AssignmentDetailResponse['assignment'];
  submission: AssignmentDetailResponse['submission'];
}

export function AssignmentDetailCard({ assignment, submission }: AssignmentDetailCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-3xl">{assignment.title}</CardTitle>
        <div className="flex gap-2 mt-2 items-center">
          <DeadlineIndicator dueDate={assignment.due_date} />
          <AssignmentMetadataBadge
            allowLate={assignment.allow_late}
            allowResubmit={assignment.allow_resubmit}
          />
          <span className="text-sm text-gray-600">배점: {assignment.weight}%</span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div>
          <h3 className="font-semibold text-lg mb-2">과제 설명</h3>
          <p className="text-gray-700 whitespace-pre-wrap">
            {assignment.description || '설명이 없습니다.'}
          </p>
        </div>

        {submission && <SubmissionStatusCard submission={submission} />}

        <SubmitButton
          assignmentId={assignment.id}
          assignmentStatus={assignment.status}
          dueDate={assignment.due_date}
          allowLate={assignment.allow_late}
          allowResubmit={assignment.allow_resubmit}
          hasSubmission={!!submission}
        />
      </CardContent>
    </Card>
  );
}
