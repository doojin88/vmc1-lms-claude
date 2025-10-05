export const submissionErrorCodes = {
  notEnrolled: 'SUBMISSION_NOT_ENROLLED',
  assignmentNotFound: 'SUBMISSION_ASSIGNMENT_NOT_FOUND',
  assignmentClosed: 'SUBMISSION_ASSIGNMENT_CLOSED',
  deadlinePassed: 'SUBMISSION_DEADLINE_PASSED',
  resubmitNotAllowed: 'SUBMISSION_RESUBMIT_NOT_ALLOWED',
  submissionFailed: 'SUBMISSION_FAILED',
  fetchFailed: 'SUBMISSION_FETCH_FAILED',
} as const;

export type SubmissionServiceError =
  (typeof submissionErrorCodes)[keyof typeof submissionErrorCodes];
