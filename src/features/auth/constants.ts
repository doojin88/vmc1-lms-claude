import type { UserRole } from './types';

export const USER_ROLES: UserRole[] = ['learner', 'instructor'];

export const PASSWORD_POLICY = {
  minLength: 8,
  requiresNumber: true,
  requiresLetter: true,
} as const;

export const REDIRECT_PATHS: Record<UserRole, string> = {
  learner: '/courses',
  instructor: '/instructor/dashboard',
} as const;
