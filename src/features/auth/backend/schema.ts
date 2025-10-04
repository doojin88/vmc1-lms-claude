import { z } from 'zod';
import { phoneSchema } from '@/lib/validators/phone';
import { passwordSchema } from '@/lib/validators/password';

export const SignupRequestSchema = z.object({
  email: z.string().email('유효한 이메일 주소를 입력해주세요'),
  password: passwordSchema,
  role: z.enum(['learner', 'instructor'], {
    errorMap: () => ({ message: '역할을 선택해주세요' }),
  }),
  name: z.string().min(1, '이름을 입력해주세요'),
  phone: phoneSchema,
  termsAgreed: z.boolean().refine((val) => val === true, {
    message: '약관에 동의해주세요',
  }),
});

export const SignupResponseSchema = z.object({
  token: z.string(),
  role: z.enum(['learner', 'instructor']),
  userId: z.string().uuid(),
});

export type SignupRequest = z.infer<typeof SignupRequestSchema>;
export type SignupResponse = z.infer<typeof SignupResponseSchema>;
