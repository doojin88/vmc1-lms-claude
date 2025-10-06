'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EnrollButton } from '@/features/enrollment/components/enroll-button';
import type { Course } from '../types';
import { COURSE_CATEGORIES, COURSE_DIFFICULTIES } from '../constants';

interface CourseCardProps {
  course: Course;
  onClick: () => void;
}

export const CourseCard = ({ course, onClick }: CourseCardProps) => {
  const categoryLabel = COURSE_CATEGORIES.find((c) => c.value === course.category)?.label;
  const difficultyLabel = COURSE_DIFFICULTIES.find(
    (d) => d.value === course.difficulty
  )?.label;

  return (
    <Card
      className="cursor-pointer hover:shadow-lg transition-shadow"
      onClick={onClick}
    >
      <CardHeader>
        <CardTitle>{course.title}</CardTitle>
        <div className="text-sm text-gray-500">강사: {course.instructorName}</div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-700 line-clamp-2">{course.description}</p>
        <div className="flex gap-2 mt-2">
          {categoryLabel && <Badge>{categoryLabel}</Badge>}
          {difficultyLabel && <Badge variant="outline">{difficultyLabel}</Badge>}
        </div>
        <div className="text-sm text-gray-500 mt-2">
          수강생 {course.enrollmentCount}명
        </div>
        <div className="mt-4" onClick={(e) => e.stopPropagation()}>
          <EnrollButton courseId={course.id} />
        </div>
      </CardContent>
    </Card>
  );
};
