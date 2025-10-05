'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { weightSchema } from '@/lib/validators/weight';
import { useCreateAssignment } from '../hooks/useCreateAssignment';
import { useUpdateAssignment } from '../hooks/useUpdateAssignment';
import type { AssignmentResponse } from '../lib/dto';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

const assignmentFormSchema = z
  .object({
    title: z.string().min(1, '제목을 입력해주세요'),
    description: z.string().optional(),
    dueDate: z.string().min(1, '마감일을 입력해주세요'),
    weight: weightSchema,
    allowLate: z.boolean().default(false),
    allowResubmit: z.boolean().default(false),
  })
  .refine(
    (data) => {
      if (!data.dueDate) return true;
      return new Date(data.dueDate) > new Date();
    },
    {
      message: '마감일은 현재 시각 이후로 설정해주세요',
      path: ['dueDate'],
    }
  );

type AssignmentFormValues = z.infer<typeof assignmentFormSchema>;

interface AssignmentFormProps {
  mode: 'create' | 'update';
  courseId: string;
  assignmentId?: string;
  defaultValues?: AssignmentResponse;
  onSuccess?: () => void;
}

export function AssignmentForm({
  mode,
  courseId,
  assignmentId,
  defaultValues,
  onSuccess,
}: AssignmentFormProps) {
  const createMutation = useCreateAssignment();
  const updateMutation = useUpdateAssignment({
    assignmentId: assignmentId || '',
    courseId,
  });

  const form = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: defaultValues
      ? {
          title: defaultValues.title,
          description: defaultValues.description || '',
          dueDate: format(new Date(defaultValues.dueDate), "yyyy-MM-dd'T'HH:mm"),
          weight: defaultValues.weight,
          allowLate: defaultValues.allowLate,
          allowResubmit: defaultValues.allowResubmit,
        }
      : {
          title: '',
          description: '',
          dueDate: '',
          weight: 0,
          allowLate: false,
          allowResubmit: false,
        },
  });

  const isRestrictedField =
    mode === 'update' &&
    defaultValues &&
    (defaultValues.status === 'published' || defaultValues.status === 'closed');

  const handleSubmit = async (
    values: AssignmentFormValues,
    status?: 'draft' | 'published'
  ) => {
    if (mode === 'create') {
      await createMutation.mutateAsync({
        courseId,
        title: values.title,
        description: values.description,
        dueDate: new Date(values.dueDate).toISOString(),
        weight: values.weight,
        allowLate: values.allowLate,
        allowResubmit: values.allowResubmit,
        status,
      });
      onSuccess?.();
    } else {
      await updateMutation.mutateAsync({
        title: isRestrictedField ? undefined : values.title,
        description: values.description,
        dueDate: isRestrictedField
          ? undefined
          : new Date(values.dueDate).toISOString(),
        weight: isRestrictedField ? undefined : values.weight,
        allowLate: values.allowLate,
        allowResubmit: values.allowResubmit,
      });
      onSuccess?.();
    }
  };

  const error = createMutation.error || updateMutation.error;

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>
            {error instanceof Error ? error.message : '오류가 발생했습니다'}
          </AlertDescription>
        </Alert>
      )}

      {isRestrictedField && (
        <Alert>
          <AlertDescription>
            게시되거나 마감된 과제는 제목, 마감일, 비중을 수정할 수 없습니다.
          </AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form className="space-y-6">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>제목 *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled={isRestrictedField || form.formState.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>설명</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    disabled={form.formState.isSubmitting}
                    rows={4}
                  />
                </FormControl>
                <FormDescription>과제에 대한 상세 설명을 입력하세요</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="dueDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>마감일 *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="datetime-local"
                    disabled={isRestrictedField || form.formState.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="weight"
            render={({ field }) => (
              <FormItem>
                <FormLabel>점수 비중 (0-100) *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="number"
                    min={0}
                    max={100}
                    disabled={isRestrictedField || form.formState.isSubmitting}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                  />
                </FormControl>
                <FormDescription>
                  전체 과제에서 이 과제가 차지하는 점수 비중입니다
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="allowLate"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={form.formState.isSubmitting}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>지각 제출 허용</FormLabel>
                  <FormDescription>
                    마감일 이후에도 제출을 허용합니다
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="allowResubmit"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={form.formState.isSubmitting}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>재제출 허용</FormLabel>
                  <FormDescription>
                    채점 후 재제출 요청을 허용합니다
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />

          <div className="flex gap-3">
            {mode === 'create' ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={form.handleSubmit((values) =>
                    handleSubmit(values, 'draft')
                  )}
                  disabled={form.formState.isSubmitting}
                >
                  임시저장
                </Button>
                <Button
                  type="button"
                  onClick={form.handleSubmit((values) =>
                    handleSubmit(values, 'published')
                  )}
                  disabled={form.formState.isSubmitting}
                >
                  게시하기
                </Button>
              </>
            ) : (
              <Button
                type="button"
                onClick={form.handleSubmit((values) => handleSubmit(values))}
                disabled={form.formState.isSubmitting}
              >
                저장
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}
