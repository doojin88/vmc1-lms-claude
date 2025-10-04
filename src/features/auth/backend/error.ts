export const authErrorCodes = {
  emailExists: 'EMAIL_EXISTS',
  weakPassword: 'WEAK_PASSWORD',
  authFailed: 'AUTH_FAILED',
  profileCreationFailed: 'PROFILE_CREATION_FAILED',
  termsAgreementFailed: 'TERMS_AGREEMENT_FAILED',
  validationError: 'VALIDATION_ERROR',
} as const;

export type AuthServiceError =
  (typeof authErrorCodes)[keyof typeof authErrorCodes];
