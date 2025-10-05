export const assignmentErrorCodes = {
  assignmentNotFound: 'ASSIGNMENT_NOT_FOUND',
  notEnrolled: 'NOT_ENROLLED',
  dbQueryFailed: 'DB_QUERY_FAILED',
  accessDenied: 'ACCESS_DENIED',
} as const;

export type AssignmentServiceError =
  (typeof assignmentErrorCodes)[keyof typeof assignmentErrorCodes];
