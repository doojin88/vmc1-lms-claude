'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import type { Course } from '../types';
import { COURSE_CATEGORIES, COURSE_DIFFICULTIES } from '../constants';

interface CourseDetailProps {
  course: Course;
}

export const CourseDetail = ({ course }: CourseDetailProps) => {
  const categoryLabel = COURSE_CATEGORIES.find((c) => c.value === course.category)?.label;
  const difficultyLabel = COURSE_DIFFICULTIES.find(
    (d) => d.value === course.difficulty
  )?.label;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">{course.title}</CardTitle>
        <div className="flex gap-2 mt-2">
          {categoryLabel && <Badge>{categoryLabel}</Badge>}
          {difficultyLabel && <Badge variant="outline">{difficultyLabel}</Badge>}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="font-semibold text-lg">강사</h3>
          <p className="text-gray-700">{course.instructorName}</p>
        </div>

        <Separator />

        <div>
          <h3 className="font-semibold text-lg">코스 설명</h3>
          <p className="text-gray-700 whitespace-pre-wrap">
            {course.description || '설명이 없습니다.'}
          </p>
        </div>

        <Separator />

        <div>
          <h3 className="font-semibold text-lg">수강 정보</h3>
          <p className="text-gray-600">현재 수강생: {course.enrollmentCount}명</p>
        </div>
      </CardContent>
    </Card>
  );
};
