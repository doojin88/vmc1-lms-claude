'use client';

import { use } from 'react';
import { CourseDetail } from '@/features/course/components/course-detail';
import { EnrollButton } from '@/features/enrollment/components/enroll-button';
import { useCourse } from '@/features/course/hooks/useCourse';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

interface CourseDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function CourseDetailPage({ params }: CourseDetailPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { data: course, isLoading, error } = useCourse(id);

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">로딩 중...</div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center text-red-500">
          코스를 불러오는 중 오류가 발생했습니다.
        </div>
        <div className="text-center mt-4">
          <Button onClick={() => router.push('/courses')}>코스 목록으로</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <Button variant="outline" onClick={() => router.back()}>
          ← 뒤로가기
        </Button>
      </div>

      <div className="space-y-6">
        <CourseDetail course={course as unknown as import('@/features/course/types').Course} />

        <div className="flex justify-end">
          <EnrollButton courseId={course.id} />
        </div>
      </div>
    </div>
  );
}
