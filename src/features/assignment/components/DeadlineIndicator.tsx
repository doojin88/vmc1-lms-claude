'use client';

import { calculateDday } from '../lib/deadline-calculator';

interface DeadlineIndicatorProps {
  dueDate: string;
}

export function DeadlineIndicator({ dueDate }: DeadlineIndicatorProps) {
  const { dday, isPast } = calculateDday(dueDate);

  return (
    <span className={`text-sm font-medium ${isPast ? 'text-red-600' : 'text-blue-600'}`}>
      {isPast ? '마감됨' : `D-${dday}`}
    </span>
  );
}
