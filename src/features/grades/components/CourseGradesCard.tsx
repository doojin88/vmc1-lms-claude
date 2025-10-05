'use client';

import type { CourseGrade } from '../backend/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GradeSummary } from './GradeSummary';
import { AssignmentGradeRow } from './AssignmentGradeRow';

interface CourseGradesCardProps {
  courseGrade: CourseGrade;
}

export function CourseGradesCard({ courseGrade }: CourseGradesCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{courseGrade.courseTitle}</CardTitle>
        <p className="text-sm text-gray-500">강사: {courseGrade.instructorName}</p>
      </CardHeader>

      <CardContent>
        <GradeSummary
          totalScore={courseGrade.totalScore}
          progress={{
            submitted: courseGrade.progress.submitted ?? 0,
            total: courseGrade.progress.total ?? 0,
            percentage: courseGrade.progress.percentage ?? 0,
          }}
        />

        <div className="mt-6 space-y-2">
          {courseGrade.assignments.map((assignment) => (
            <AssignmentGradeRow key={assignment.assignmentId} grade={assignment} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
