import { differenceInDays, isPast } from 'date-fns';

export const calculateDday = (dueDate: string): { dday: number; isPast: boolean } => {
  const due = new Date(dueDate);
  const now = new Date();
  const dday = differenceInDays(due, now);

  return {
    dday: Math.max(0, dday),
    isPast: isPast(due),
  };
};

export const isPastDeadline = (dueDate: string): boolean => {
  return new Date(dueDate) < new Date();
};
