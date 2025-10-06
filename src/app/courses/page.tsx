'use client';

import { useState } from 'react';
import { CourseList } from '@/features/course/components/course-list';
import { CourseFilter } from '@/features/course/components/course-filter';
import { useCourses } from '@/features/course/hooks/useCourses';
import type { CourseFilters } from '@/features/course/types';

export default function CoursesPage() {
  const [filters, setFilters] = useState<CourseFilters>({
    sortBy: 'latest',
  });

  const { data: courses, isLoading, error } = useCourses(filters);

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">코스 카탈로그</h1>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <CourseFilter filters={filters} onChange={setFilters} />
        </div>

        <div className="lg:col-span-3">
          {isLoading && <div className="text-center py-8">로딩 중...</div>}

          {error && (
            <div className="text-center py-8 text-red-500">
              코스를 불러오는 중 오류가 발생했습니다.
            </div>
          )}

          {courses && <CourseList courses={courses as unknown as import('@/features/course/types').Course[]} />}
        </div>
      </div>
    </div>
  );
}
