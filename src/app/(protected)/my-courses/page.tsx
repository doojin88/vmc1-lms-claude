'use client';

import { useRouter } from 'next/navigation';
import { useMyCourses } from '@/features/course/hooks/useMyCourses';
import { CourseCard } from '@/features/course/components/course-card';
import type { Course } from '@/features/course/types';

export default function MyCoursesPage() {
  const router = useRouter();
  const { data: courses, isLoading, error } = useMyCourses();

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">로딩 중...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center text-red-500">
          코스를 불러오는 중 오류가 발생했습니다.
        </div>
      </div>
    );
  }

  if (!courses || courses.length === 0) {
    return (
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6">내 수강 코스</h1>
        <div className="text-center text-gray-500 py-8">
          수강 중인 코스가 없습니다.
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">내 수강 코스</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map((course) => (
          <div
            key={course.id}
            onClick={() => router.push(`/courses/${course.id}/assignments`)}
            className="cursor-pointer"
          >
            <CourseCard course={course as Course} onClick={() => {}} />
          </div>
        ))}
      </div>
    </div>
  );
}
