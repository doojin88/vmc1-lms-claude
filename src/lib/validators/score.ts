import { z } from 'zod';

export const validateScore = (score: number): boolean => {
  return score >= 0 && score <= 100;
};

export const scoreSchema = z
  .number()
  .min(0, '점수는 0 이상이어야 합니다')
  .max(100, '점수는 100 이하여야 합니다');
