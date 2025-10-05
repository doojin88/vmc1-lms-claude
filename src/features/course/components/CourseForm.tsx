'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateCourse } from '../hooks/useCreateCourse';
import { useUpdateCourse } from '../hooks/useUpdateCourse';
import type { InstructorCourseResponse } from '../lib/dto';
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
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const courseFormSchema = z.object({
  title: z.string().min(1, '제목을 입력해주세요'),
  description: z.string().min(1, '설명을 입력해주세요'),
  category: z.enum(['web', 'mobile', 'data', 'ai', 'design', 'business'], {
    errorMap: () => ({ message: '카테고리를 선택해주세요' }),
  }),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced'], {
    errorMap: () => ({ message: '난이도를 선택해주세요' }),
  }),
  curriculum: z.string().optional(),
});

type CourseFormValues = z.infer<typeof courseFormSchema>;

interface CourseFormProps {
  mode: 'create' | 'update';
  courseId?: string;
  defaultValues?: InstructorCourseResponse;
  onSuccess?: () => void;
}

export function CourseForm({
  mode,
  courseId,
  defaultValues,
  onSuccess,
}: CourseFormProps) {
  const createMutation = useCreateCourse();
  const updateMutation = useUpdateCourse();

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: defaultValues
      ? {
          title: defaultValues.title,
          description: defaultValues.description || '',
          category: defaultValues.category as
            | 'web'
            | 'mobile'
            | 'data'
            | 'ai'
            | 'design'
            | 'business',
          difficulty: defaultValues.difficulty as 'beginner' | 'intermediate' | 'advanced',
          curriculum: defaultValues.curriculum || '',
        }
      : {
          title: '',
          description: '',
          category: undefined,
          difficulty: undefined,
          curriculum: '',
        },
  });

  const categoryOptions = [
    { value: 'web', label: '웹 개발' },
    { value: 'mobile', label: '모바일' },
    { value: 'data', label: '데이터' },
    { value: 'ai', label: 'AI' },
    { value: 'design', label: '디자인' },
    { value: 'business', label: '비즈니스' },
  ];

  const difficultyOptions = [
    { value: 'beginner', label: '초급' },
    { value: 'intermediate', label: '중급' },
    { value: 'advanced', label: '고급' },
  ];

  const handleSubmit = async (
    values: CourseFormValues,
    status?: 'draft' | 'published'
  ) => {
    if (mode === 'create') {
      await createMutation.mutateAsync({
        title: values.title,
        description: values.description,
        category: values.category,
        difficulty: values.difficulty,
        curriculum: values.curriculum,
        status,
      });
      onSuccess?.();
    } else if (courseId) {
      await updateMutation.mutateAsync({
        courseId,
        data: {
          title: values.title,
          description: values.description,
          category: values.category,
          difficulty: values.difficulty,
          curriculum: values.curriculum,
        },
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

      <Form {...form}>
        <form className="space-y-6">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>제목 *</FormLabel>
                <FormControl>
                  <Input {...field} disabled={form.formState.isSubmitting} />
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
                <FormLabel>설명 *</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    disabled={form.formState.isSubmitting}
                    rows={4}
                  />
                </FormControl>
                <FormDescription>코스에 대한 상세 설명을 입력하세요</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>카테고리 *</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={form.formState.isSubmitting}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="카테고리를 선택하세요" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categoryOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="difficulty"
            render={({ field }) => (
              <FormItem>
                <FormLabel>난이도 *</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={form.formState.isSubmitting}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="난이도를 선택하세요" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {difficultyOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="curriculum"
            render={({ field }) => (
              <FormItem>
                <FormLabel>커리큘럼</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    disabled={form.formState.isSubmitting}
                    rows={6}
                  />
                </FormControl>
                <FormDescription>
                  코스의 학습 내용과 순서를 입력하세요 (선택 사항)
                </FormDescription>
                <FormMessage />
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
