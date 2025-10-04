import { z } from 'zod';

export const validatePassword = (password: string): boolean => {
  const hasMinLength = password.length >= 8;
  const hasNumber = /\d/.test(password);
  const hasLetter = /[a-zA-Z]/.test(password);

  return hasMinLength && hasNumber && hasLetter;
};

export const passwordSchema = z
  .string()
  .min(8, '비밀번호는 최소 8자 이상이어야 합니다')
  .refine(validatePassword, {
    message: '비밀번호는 영문과 숫자를 포함해야 합니다',
  });
