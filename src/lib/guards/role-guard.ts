export type UserRole = 'learner' | 'instructor';

export class RoleGuardError extends Error {
  constructor(
    message: string,
    public requiredRole: UserRole
  ) {
    super(message);
    this.name = 'RoleGuardError';
  }
}

export const requireRole = (userRole: UserRole | null, requiredRole: UserRole): void => {
  if (userRole !== requiredRole) {
    throw new RoleGuardError(
      `이 기능은 ${requiredRole} 역할만 사용할 수 있습니다`,
      requiredRole
    );
  }
};

export const requireLearner = (userRole: UserRole | null): void => {
  requireRole(userRole, 'learner');
};

export const requireInstructor = (userRole: UserRole | null): void => {
  requireRole(userRole, 'instructor');
};
