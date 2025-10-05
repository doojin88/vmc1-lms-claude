import { isPastDeadline } from './date';

export interface DeadlineCheckResult {
  canSubmit: boolean;
  isLate: boolean;
  reason?: string;
}

export const checkDeadline = (
  dueDate: string,
  allowLate: boolean,
  assignmentStatus: string
): DeadlineCheckResult => {
  // 마감된 과제
  if (assignmentStatus === 'closed') {
    return {
      canSubmit: false,
      isLate: false,
      reason: '마감된 과제는 제출할 수 없습니다',
    };
  }

  const isPast = isPastDeadline(dueDate);

  // 마감일 전
  if (!isPast) {
    return { canSubmit: true, isLate: false };
  }

  // 마감일 후 + 지각 허용
  if (allowLate) {
    return { canSubmit: true, isLate: true };
  }

  // 마감일 후 + 지각 불허
  return {
    canSubmit: false,
    isLate: false,
    reason: '제출 기간이 종료되었습니다',
  };
};
