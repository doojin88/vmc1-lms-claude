'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAssignmentDetail } from '@/features/assignment/hooks/useAssignmentDetail';
import { useCourseAssignments } from '@/features/assignment/hooks/useCourseAssignments';
import { useMySubmission } from '@/features/submission/hooks/useMySubmission';
import { AssignmentDetailCard } from '@/features/assignment/components/AssignmentDetailCard';
import { AssignmentListItem } from '@/features/assignment/components/AssignmentListItem';
import { SubmissionForm } from '@/features/submission/components/SubmissionForm';
import { SubmissionStatus } from '@/features/submission/components/SubmissionStatus';
import { checkSubmissionAvailability } from '@/features/assignment/lib/status-checker';

interface AssignmentDetailPageProps {
  params: Promise<{ id: string; assignmentId: string }>;
}

export default function AssignmentDetailPage({ params }: AssignmentDetailPageProps) {
  const { id: courseId, assignmentId } = use(params);
  const router = useRouter();

  const { data: assignmentList } = useCourseAssignments(courseId);
  const { data, isLoading, error } = useAssignmentDetail(assignmentId);
  const { data: mySubmission, refetch: refetchSubmission } = useMySubmission(assignmentId);

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">로딩 중...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center text-red-500 mb-4">
          과제를 불러올 수 없습니다.
        </div>
        <div className="text-center">
          <Button onClick={() => router.back()}>뒤로가기</Button>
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

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {assignmentList && assignmentList.assignments.length > 0 && (
          <aside className="lg:col-span-1">
            <h2 className="font-bold mb-4">과제 목록</h2>
            <div className="space-y-1">
              {assignmentList.assignments.map((assignment) => (
                <AssignmentListItem
                  key={assignment.id}
                  assignment={assignment}
                  courseId={courseId}
                  isActive={assignment.id === assignmentId}
                />
              ))}
            </div>
          </aside>
        )}

        <main className={assignmentList && assignmentList.assignments.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'}>
          <AssignmentDetailCard
            assignment={data.assignment}
            submission={data.submission}
          />

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>제출 상태</CardTitle>
            </CardHeader>
            <CardContent>
              <SubmissionStatus
                submission={mySubmission ?? data.submission}
                assignment={data.assignment}
              />
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>과제 제출</CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const availability = checkSubmissionAvailability({
                  assignmentStatus: data.assignment.status,
                  dueDate: data.assignment.due_date,
                  allowLate: data.assignment.allow_late,
                  allowResubmit: data.assignment.allow_resubmit,
                  hasSubmission: !!(mySubmission ?? data.submission),
                });

                if (!availability.canSubmit) {
                  return (
                    <div className="text-gray-500">{availability.message}</div>
                  );
                }

                return (
                  <SubmissionForm
                    assignmentId={assignmentId}
                    existingSubmission={mySubmission ?? data.submission}
                    allowResubmit={data.assignment.allow_resubmit}
                    onSuccess={() => {
                      refetchSubmission();
                    }}
                  />
                );
              })()}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
