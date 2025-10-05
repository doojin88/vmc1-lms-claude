'use client';

import { useRouter } from 'next/navigation';
import type { Course } from '../types';
import { CourseCard } from './course-card';

interface CourseListProps {
  courses: Course[];
}

export const CourseList = ({ courses }: CourseListProps) => {
  const router = useRouter();

  if (courses.length === 0) {
    return (
      <div className="text-center text-gray-500 py-8">
        조건에 맞는 코스가 없습니다.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {courses.map((course) => (
        <CourseCard
          key={course.id}
          course={course}
          onClick={() => router.push(`/courses/${course.id}`)}
        />
      ))}
    </div>
  );
};
