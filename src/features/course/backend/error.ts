export const courseErrorCodes = {
  fetchError: 'COURSE_FETCH_ERROR',
  notFound: 'COURSE_NOT_FOUND',
  validationError: 'COURSE_VALIDATION_ERROR',
  accessDenied: 'COURSE_ACCESS_DENIED',
  unauthorized: 'COURSE_UNAUTHORIZED',
  createFailed: 'COURSE_CREATE_FAILED',
  updateFailed: 'COURSE_UPDATE_FAILED',
  publishFailed: 'COURSE_PUBLISH_FAILED',
  archiveFailed: 'COURSE_ARCHIVE_FAILED',
  deleteFailed: 'COURSE_DELETE_FAILED',
} as const;

export type CourseServiceError =
  (typeof courseErrorCodes)[keyof typeof courseErrorCodes];
