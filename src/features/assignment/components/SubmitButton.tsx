'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { checkSubmissionAvailability } from '../lib/status-checker';

interface SubmitButtonProps {
  assignmentId: string;
  assignmentStatus: 'draft' | 'published' | 'closed';
  dueDate: string;
  allowLate: boolean;
  allowResubmit: boolean;
  hasSubmission: boolean;
}

export function SubmitButton({
  assignmentId,
  assignmentStatus,
  dueDate,
  allowLate,
  allowResubmit,
  hasSubmission,
}: SubmitButtonProps) {
  const router = useRouter();
  const { canSubmit, message } = checkSubmissionAvailability({
    assignmentStatus,
    dueDate,
    allowLate,
    allowResubmit,
    hasSubmission,
  });

  const handleClick = () => {
    router.push(`/assignments/${assignmentId}/submit`);
  };

  return (
    <div>
      <Button
        onClick={handleClick}
        disabled={!canSubmit}
        className={
          canSubmit
            ? 'bg-blue-600 text-white hover:bg-blue-700'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }
      >
        {hasSubmission && allowResubmit ? '재제출하기' : '제출하기'}
      </Button>
      {!canSubmit && message && (
        <p className="text-sm text-red-600 mt-2">{message}</p>
      )}
    </div>
  );
}
