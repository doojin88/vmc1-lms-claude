export const enrollmentErrorCodes = {
  alreadyEnrolled: 'ALREADY_ENROLLED',
  courseNotFound: 'ENROLLMENT_COURSE_NOT_FOUND',
  enrollmentFailed: 'ENROLLMENT_FAILED',
  roleNotAllowed: 'ENROLLMENT_ROLE_NOT_ALLOWED',
} as const;

export type EnrollmentServiceError =
  (typeof enrollmentErrorCodes)[keyof typeof enrollmentErrorCodes];
