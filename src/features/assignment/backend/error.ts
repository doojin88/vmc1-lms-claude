export const assignmentErrorCodes = {
  assignmentNotFound: 'ASSIGNMENT_NOT_FOUND',
  notEnrolled: 'NOT_ENROLLED',
  dbQueryFailed: 'DB_QUERY_FAILED',
  accessDenied: 'ACCESS_DENIED',
  // UC-006 추가 에러 코드
  unauthorized: 'ASSIGNMENT_UNAUTHORIZED',
  createFailed: 'ASSIGNMENT_CREATE_FAILED',
  updateFailed: 'ASSIGNMENT_UPDATE_FAILED',
  closeFailed: 'ASSIGNMENT_CLOSE_FAILED',
  publishFailed: 'ASSIGNMENT_PUBLISH_FAILED',
  cannotDelete: 'ASSIGNMENT_CANNOT_DELETE',
  invalidDueDate: 'ASSIGNMENT_INVALID_DUE_DATE',
} as const;

export type AssignmentServiceError =
  (typeof assignmentErrorCodes)[keyof typeof assignmentErrorCodes];
