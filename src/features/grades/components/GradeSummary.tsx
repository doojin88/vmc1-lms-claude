'use client';

import { getProgressColor, getProgressLabel } from '@/lib/utils/progress-calculator';

interface GradeSummaryProps {
  totalScore: number | null;
  progress: {
    submitted: number;
    total: number;
    percentage: number;
  };
}

export function GradeSummary({ totalScore, progress }: GradeSummaryProps) {
  const progressColor = getProgressColor(progress.percentage);
  const progressLabel = getProgressLabel(progress.percentage);

  const colorClasses = {
    green: 'bg-green-50',
    yellow: 'bg-yellow-50',
    red: 'bg-red-50',
  };

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="p-4 bg-blue-50 rounded">
        <p className="text-sm text-gray-600">총점</p>
        <p className="text-2xl font-bold">
          {totalScore !== null ? `${totalScore}점` : '계산 불가'}
        </p>
        {totalScore === null && (
          <p className="text-xs text-gray-500 mt-1">아직 채점된 과제가 없습니다</p>
        )}
      </div>

      <div className={`p-4 ${colorClasses[progressColor]} rounded`}>
        <p className="text-sm text-gray-600">진행률</p>
        <p className="text-2xl font-bold">{progress.percentage}%</p>
        <p className="text-xs text-gray-600 mt-1">
          {progress.submitted}/{progress.total} ({progressLabel})
        </p>
      </div>
    </div>
  );
}
