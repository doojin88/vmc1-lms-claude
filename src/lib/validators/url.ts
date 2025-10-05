import { z } from 'zod';

export const validateUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const urlSchema = z.string().refine(validateUrl, {
  message: '올바른 URL 형식을 입력해주세요',
});

export const optionalUrlSchema = z
  .string()
  .optional()
  .refine((val) => !val || validateUrl(val), {
    message: '올바른 URL 형식을 입력해주세요',
  });
