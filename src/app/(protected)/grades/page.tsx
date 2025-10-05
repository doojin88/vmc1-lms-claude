'use client';

import { useMyGrades } from '@/features/grades/hooks/useMyGrades';
import { CourseGradesCard } from '@/features/grades/components/CourseGradesCard';

export default function GradesPage() {
  const { data: grades, isLoading, error } = useMyGrades();

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <p>로딩 중...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <p className="text-red-500">성적을 불러오는 중 오류가 발생했습니다</p>
      </div>
    );
  }

  if (!grades || grades.courses.length === 0) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center py-12">
          <p className="text-gray-500">수강 중인 코스가 없습니다</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">내 성적</h1>

      <div className="space-y-6">
        {grades.courses.map((course) => (
          <CourseGradesCard key={course.courseId} courseGrade={course} />
        ))}
      </div>
    </div>
  );
}
