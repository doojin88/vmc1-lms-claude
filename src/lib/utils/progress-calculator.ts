export interface ProgressInput {
  total: number;
  completed: number;
}

export const calculateProgress = (total: number, completed: number): number => {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
};

export const getProgressColor = (
  percentage: number
): 'green' | 'yellow' | 'red' => {
  if (percentage >= 80) return 'green';
  if (percentage >= 50) return 'yellow';
  return 'red';
};

export const getProgressLabel = (percentage: number): string => {
  if (percentage === 100) return '완료';
  if (percentage >= 80) return '거의 완료';
  if (percentage >= 50) return '진행 중';
  return '시작';
};
