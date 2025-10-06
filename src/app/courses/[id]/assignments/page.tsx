'use client';

import { use } from 'react';
import { useCourseAssignments } from '@/features/assignment/hooks/useCourseAssignments';
import { AssignmentListItem } from '@/features/assignment/components/AssignmentListItem';

interface CourseAssignmentsPageProps {
  params: Promise<{ id: string }>;
}

export default function CourseAssignmentsPage({ params }: CourseAssignmentsPageProps) {
  const { id: courseId } = use(params);
  const { data, isLoading, error } = useCourseAssignments(courseId);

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
          과제 목록을 불러오는 중 오류가 발생했습니다.
        </div>
      </div>
    );
  }

  if (!data || data.assignments.length === 0) {
    return (
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6">과제 목록</h1>
        <div className="text-center text-gray-500 py-8">
          아직 등록된 과제가 없습니다.
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">과제 목록</h1>
      <div className="space-y-2">
        {data.assignments.map((assignment) => (
          <AssignmentListItem
            key={assignment.id}
            assignment={assignment}
            courseId={courseId}
            isActive={false}
          />
        ))}
      </div>
    </div>
  );
}
