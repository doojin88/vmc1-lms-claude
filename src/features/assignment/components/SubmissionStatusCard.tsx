'use client';

import type { AssignmentDetailResponse } from '../backend/schema';

interface SubmissionStatusCardProps {
  submission: NonNullable<AssignmentDetailResponse['submission']>;
}

export function SubmissionStatusCard({ submission }: SubmissionStatusCardProps) {
  return (
    <div className="border-l-4 border-blue-500 bg-blue-50 p-4 mb-4">
      <h3 className="font-semibold mb-2">제출 내역</h3>
      <p className="text-sm text-gray-700 mb-2 whitespace-pre-wrap">
        {submission.content_text}
      </p>
      {submission.content_link && (
        <a
          href={submission.content_link}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 text-sm underline"
        >
          첨부 링크
        </a>
      )}

      {submission.status === 'graded' && submission.score !== null && (
        <div className="mt-4 border-t pt-4">
          <p className="font-semibold">점수: {submission.score}점</p>
          {submission.feedback && (
            <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">
              피드백: {submission.feedback}
            </p>
          )}
        </div>
      )}

      {submission.status === 'resubmission_required' && (
        <div className="mt-4 border-t pt-4">
          <p className="text-amber-600 font-medium">재제출이 필요합니다</p>
          {submission.feedback && (
            <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">
              피드백: {submission.feedback}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
