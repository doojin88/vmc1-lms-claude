import { z } from 'zod';

export const validatePhone = (phone: string): boolean => {
  const phoneRegex = /^010-\d{4}-\d{4}$/;
  return phoneRegex.test(phone);
};

export const phoneSchema = z.string().refine(validatePhone, {
  message: '휴대폰번호는 010-XXXX-XXXX 형식이어야 합니다',
});
