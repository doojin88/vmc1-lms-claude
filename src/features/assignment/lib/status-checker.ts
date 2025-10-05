import { isPastDeadline } from './deadline-calculator';

interface StatusCheckParams {
  assignmentStatus: 'draft' | 'published' | 'closed';
  dueDate: string;
  allowLate: boolean;
  allowResubmit: boolean;
  hasSubmission: boolean;
}

interface StatusCheckResult {
  canSubmit: boolean;
  message: string | null;
}

export const checkSubmissionAvailability = ({
  assignmentStatus,
  dueDate,
  allowLate,
  allowResubmit,
  hasSubmission,
}: StatusCheckParams): StatusCheckResult => {
  if (assignmentStatus === 'closed') {
    return { canSubmit: false, message: '마감된 과제는 제출할 수 없습니다' };
  }

  if (assignmentStatus === 'draft') {
    return { canSubmit: false, message: '아직 공개되지 않은 과제입니다' };
  }

  const isPast = isPastDeadline(dueDate);

  if (!isPast) {
    return { canSubmit: true, message: null };
  }

  if (isPast && allowLate) {
    return { canSubmit: true, message: '지각 제출입니다' };
  }

  if (hasSubmission && allowResubmit) {
    return { canSubmit: true, message: null };
  }

  return { canSubmit: false, message: '제출 기간이 종료되었습니다' };
};
