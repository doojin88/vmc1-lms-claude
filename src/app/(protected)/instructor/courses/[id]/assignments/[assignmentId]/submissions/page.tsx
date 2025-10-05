'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSubmissions } from '@/features/grading/hooks/useSubmissions';
import { useAssignmentDetail } from '@/features/assignment/hooks/useAssignmentDetail';
import { SubmissionListItem } from '@/features/grading/components/SubmissionListItem';
import { SubmissionDetailModal } from '@/features/grading/components/SubmissionDetailModal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import type { SubmissionWithStudent } from '@/features/grading/lib/dto';

interface SubmissionsPageProps {
  params: Promise<{
    id: string;
    assignmentId: string;
  }>;
}

export default function SubmissionsPage({ params }: SubmissionsPageProps) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [selectedSubmission, setSelectedSubmission] =
    useState<SubmissionWithStudent | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const { data: assignment, isLoading: assignmentLoading } =
    useAssignmentDetail(resolvedParams.assignmentId);

  const { data: submissions, isLoading: submissionsLoading } = useSubmissions(
    resolvedParams.assignmentId
  );

  const handleBack = () => {
    router.push(
      `/courses/${resolvedParams.id}/assignments/${resolvedParams.assignmentId}`
    );
  };

  const handleSubmissionClick = (submission: SubmissionWithStudent) => {
    setSelectedSubmission(submission);
    setModalOpen(true);
  };

  if (assignmentLoading || submissionsLoading) {
    return (
      <div className="container mx-auto p-6">
        <p>로딩 중...</p>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="container mx-auto p-6">
        <p>과제를 찾을 수 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <Button variant="ghost" onClick={handleBack} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          과제로 돌아가기
        </Button>
        <h1 className="text-3xl font-bold">{assignment.assignment.title}</h1>
        <p className="text-gray-600 mt-2">제출물 목록</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            제출물 ({submissions?.length ?? 0}개)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!submissions || submissions.length === 0 ? (
            <p className="text-gray-500">아직 제출물이 없습니다.</p>
          ) : (
            <div className="space-y-3">
              {submissions.map((submission) => (
                <SubmissionListItem
                  key={submission.id}
                  submission={submission}
                  onClick={() => handleSubmissionClick(submission)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <SubmissionDetailModal
        submission={selectedSubmission}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  );
}
