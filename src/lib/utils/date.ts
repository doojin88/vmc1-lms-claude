import { isAfter, isBefore, parseISO } from 'date-fns';

export const isBeforeDeadline = (
  deadline: string,
  now: Date = new Date()
): boolean => {
  return isBefore(now, parseISO(deadline));
};

export const isAfterDeadline = (
  deadline: string,
  now: Date = new Date()
): boolean => {
  return isAfter(now, parseISO(deadline));
};

export const isPastDeadline = isAfterDeadline;
