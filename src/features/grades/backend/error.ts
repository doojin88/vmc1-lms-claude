export const gradesErrorCodes = {
  fetchFailed: 'GRADES_FETCH_FAILED',
  unauthorized: 'GRADES_UNAUTHORIZED',
} as const;

export type GradesServiceError =
  (typeof gradesErrorCodes)[keyof typeof gradesErrorCodes];
