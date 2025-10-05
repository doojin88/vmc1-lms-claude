import { z } from 'zod';

export const validateWeight = (weight: number): boolean => {
  return weight >= 0 && weight <= 100;
};

export const weightSchema = z
  .number()
  .min(0, '점수 비중은 0 이상이어야 합니다')
  .max(100, '점수 비중은 100 이하여야 합니다');
