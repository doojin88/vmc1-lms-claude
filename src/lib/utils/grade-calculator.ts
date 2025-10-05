export interface GradeInput {
  score: number | null;
  weight: number;
  status: string;
}

export const calculateTotalScore = (grades: GradeInput[]): number | null => {
  const gradedItems = grades.filter(
    (g) => g.status === 'graded' && g.score !== null
  );

  if (gradedItems.length === 0) {
    return null;
  }

  const total = gradedItems.reduce((sum, item) => {
    return sum + (item.score! * item.weight) / 100;
  }, 0);

  return Math.round(total * 100) / 100;
};

export const calculateWeightedAverage = (
  items: { score: number; weight: number }[]
): number => {
  if (items.length === 0) return 0;

  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight === 0) return 0;

  const weightedSum = items.reduce(
    (sum, item) => sum + item.score * item.weight,
    0
  );
  return Math.round((weightedSum / totalWeight) * 100) / 100;
};
