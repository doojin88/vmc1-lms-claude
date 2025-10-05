'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSubmission } from '../hooks/useSubmission';
import {
  SubmissionRequestSchema,
  type SubmissionRequest,
  type SubmissionResponse,
} from '../backend/schema';

interface SubmissionFormProps {
  assignmentId: string;
  existingSubmission?: SubmissionResponse | null;
  allowResubmit: boolean;
  onSuccess?: () => void;
}

export const SubmissionForm = ({
  assignmentId,
  existingSubmission,
  allowResubmit,
  onSuccess,
}: SubmissionFormProps) => {
  const form = useForm<SubmissionRequest>({
    resolver: zodResolver(SubmissionRequestSchema),
    defaultValues: {
      assignmentId,
      contentText: existingSubmission?.contentText ?? '',
      contentLink: existingSubmission?.contentLink ?? '',
    },
  });

  const submit = useSubmission();

  const onSubmit = (data: SubmissionRequest) => {
    submit.mutate(data, {
      onSuccess: () => {
        onSuccess?.();
      },
    });
  };

  const isResubmit = Boolean(existingSubmission);
  const canSubmit = !isResubmit || allowResubmit;

  if (!canSubmit) {
    return (
      <div className="text-gray-500">
        이미 제출한 과제는 수정할 수 없습니다
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="contentText">과제 내용 (필수)</Label>
        <Textarea
          id="contentText"
          {...form.register('contentText')}
          rows={10}
          placeholder="과제 내용을 입력하세요..."
          className="mt-1"
        />
        {form.formState.errors.contentText && (
          <p className="text-sm text-red-500 mt-1">
            {form.formState.errors.contentText.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="contentLink">참고 링크 (선택)</Label>
        <Input
          id="contentLink"
          type="url"
          {...form.register('contentLink')}
          placeholder="https://example.com"
          className="mt-1"
        />
        {form.formState.errors.contentLink && (
          <p className="text-sm text-red-500 mt-1">
            {form.formState.errors.contentLink.message}
          </p>
        )}
      </div>

      <Button type="submit" disabled={submit.isPending}>
        {submit.isPending
          ? '제출 중...'
          : isResubmit
            ? '재제출'
            : '제출하기'}
      </Button>

      {submit.isError && (
        <p className="text-sm text-red-500">
          제출 중 오류가 발생했습니다. 다시 시도해주세요.
        </p>
      )}

      {submit.isSuccess && (
        <p className="text-sm text-green-600">
          {submit.data.isLate ? '지각 제출되었습니다' : '제출되었습니다'}
        </p>
      )}
    </form>
  );
};
