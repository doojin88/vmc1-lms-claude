'use client';

import Link from 'next/link';
import { DeadlineIndicator } from './DeadlineIndicator';
import type { CourseAssignmentsResponse } from '../backend/schema';

interface AssignmentListItemProps {
  assignment: CourseAssignmentsResponse['assignments'][number];
  courseId: string;
  isActive: boolean;
}

export function AssignmentListItem({
  assignment,
  courseId,
  isActive,
}: AssignmentListItemProps) {
  return (
    <Link
      href={`/courses/${courseId}/assignments/${assignment.id}`}
      className={`block p-3 rounded mb-1 ${
        isActive ? 'bg-blue-100 font-semibold' : 'hover:bg-gray-100'
      }`}
    >
      <div className="flex justify-between items-center">
        <span className="text-sm">{assignment.title}</span>
        <DeadlineIndicator dueDate={assignment.due_date} />
      </div>
    </Link>
  );
}
