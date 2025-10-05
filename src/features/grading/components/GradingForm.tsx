'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { scoreSchema } from '@/lib/validators/score';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useGrading } from '../hooks/useGrading';
import { useResubmitRequest } from '../hooks/useResubmitRequest';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface GradingFormProps {
  submissionId: string;
  assignmentId: string;
  currentScore?: number | null;
  currentFeedback?: string | null;
  onSuccess?: () => void;
}

const GradingFormSchema = z.object({
  score: scoreSchema.optional(),
  feedback: z.string().min(1, '피드백을 입력해주세요'),
});

type GradingFormData = z.infer<typeof GradingFormSchema>;

export const GradingForm = ({
  submissionId,
  assignmentId,
  currentScore,
  currentFeedback,
  onSuccess,
}: GradingFormProps) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<GradingFormData>({
    resolver: zodResolver(GradingFormSchema),
    defaultValues: {
      score: currentScore ?? undefined,
      feedback: currentFeedback ?? '',
    },
  });

  const grading = useGrading({ submissionId, assignmentId });
  const resubmit = useResubmitRequest({ submissionId, assignmentId });

  const handleGrade = async (data: GradingFormData) => {
    if (data.score === undefined) {
      return;
    }

    try {
      await grading.mutateAsync({
        score: data.score,
        feedback: data.feedback,
      });
      onSuccess?.();
    } catch (error) {
      console.error('채점 실패:', error);
    }
  };

  const handleRequestResubmit = async (data: GradingFormData) => {
    try {
      await resubmit.mutateAsync({
        feedback: data.feedback,
      });
      onSuccess?.();
    } catch (error) {
      console.error('재제출 요청 실패:', error);
    }
  };

  const feedback = watch('feedback');
  const score = watch('score');

  const canGrade = score !== undefined && feedback.length > 0;
  const canRequestResubmit = feedback.length > 0;

  return (
    <div className="space-y-4">
      {grading.isSuccess && (
        <Alert>
          <AlertDescription>채점이 완료되었습니다.</AlertDescription>
        </Alert>
      )}
      {resubmit.isSuccess && (
        <Alert>
          <AlertDescription>재제출 요청이 완료되었습니다.</AlertDescription>
        </Alert>
      )}
      {grading.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            채점에 실패했습니다. 다시 시도해주세요.
          </AlertDescription>
        </Alert>
      )}
      {resubmit.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            재제출 요청에 실패했습니다. 다시 시도해주세요.
          </AlertDescription>
        </Alert>
      )}

      <div>
        <Label htmlFor="score">점수 (0-100)</Label>
        <Input
          id="score"
          type="number"
          min={0}
          max={100}
          {...register('score', { valueAsNumber: true })}
          placeholder="점수를 입력하세요"
        />
        {errors.score && (
          <p className="text-sm text-red-500 mt-1">{errors.score.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="feedback">피드백</Label>
        <Textarea
          id="feedback"
          {...register('feedback')}
          placeholder="학습자에게 전달할 피드백을 입력하세요"
          rows={5}
        />
        {errors.feedback && (
          <p className="text-sm text-red-500 mt-1">{errors.feedback.message}</p>
        )}
      </div>

      <div className="flex gap-2">
        <Button
          onClick={handleSubmit(handleGrade)}
          disabled={!canGrade || grading.isPending}
        >
          {grading.isPending ? '채점 중...' : '채점 완료'}
        </Button>
        <Button
          variant="outline"
          onClick={handleSubmit(handleRequestResubmit)}
          disabled={!canRequestResubmit || resubmit.isPending}
        >
          {resubmit.isPending ? '요청 중...' : '재제출 요청'}
        </Button>
      </div>
    </div>
  );
};
