export const gradingErrorCodes = {
  unauthorized: 'GRADING_UNAUTHORIZED',
  submissionNotFound: 'GRADING_SUBMISSION_NOT_FOUND',
  gradingFailed: 'GRADING_FAILED',
  fetchFailed: 'GRADING_FETCH_FAILED',
} as const;

export type GradingServiceError =
  (typeof gradingErrorCodes)[keyof typeof gradingErrorCodes];
