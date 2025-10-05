'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useInstructorAssignments } from '@/features/assignment/hooks/useInstructorAssignments';
import { usePublishAssignment } from '@/features/assignment/hooks/usePublishAssignment';
import { useCloseAssignment } from '@/features/assignment/hooks/useCloseAssignment';
import { AssignmentForm } from '@/features/assignment/components/AssignmentForm';
import { AssignmentStatusBadge } from '@/features/assignment/components/AssignmentStatusBadge';
import type { AssignmentResponse } from '@/features/assignment/lib/dto';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Edit, Send, Lock, FileText } from 'lucide-react';

interface AssignmentsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function AssignmentsPage({ params }: AssignmentsPageProps) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'update'>('create');
  const [selectedAssignment, setSelectedAssignment] = useState<AssignmentResponse | null>(null);

  const { data: assignments, isLoading } = useInstructorAssignments(resolvedParams.id);
  const publishMutation = usePublishAssignment({ courseId: resolvedParams.id });
  const closeMutation = useCloseAssignment({ courseId: resolvedParams.id });

  const handleCreateClick = () => {
    setDialogMode('create');
    setSelectedAssignment(null);
    setDialogOpen(true);
  };

  const handleEditClick = (assignment: AssignmentResponse) => {
    setDialogMode('update');
    setSelectedAssignment(assignment);
    setDialogOpen(true);
  };

  const handlePublish = async (assignmentId: string) => {
    await publishMutation.mutateAsync(assignmentId);
  };

  const handleClose = async (assignmentId: string) => {
    await closeMutation.mutateAsync(assignmentId);
  };

  const handleViewSubmissions = (assignmentId: string) => {
    router.push(`/instructor/courses/${resolvedParams.id}/assignments/${assignmentId}/submissions`);
  };

  const handleFormSuccess = () => {
    setDialogOpen(false);
    setSelectedAssignment(null);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <p>로딩 중...</p>
      </div>
    );
  }

  const error = publishMutation.error || closeMutation.error;

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">과제 관리</h1>
          <p className="text-gray-600 mt-2">코스의 모든 과제를 관리합니다</p>
        </div>
        <Button onClick={handleCreateClick}>
          <Plus className="w-4 h-4 mr-2" />
          새 과제 만들기
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>
            {error instanceof Error ? error.message : '오류가 발생했습니다'}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>과제 목록 ({assignments?.length ?? 0}개)</CardTitle>
        </CardHeader>
        <CardContent>
          {!assignments || assignments.length === 0 ? (
            <p className="text-gray-500">아직 과제가 없습니다.</p>
          ) : (
            <div className="space-y-4">
              {assignments.map((assignment) => (
                <Card key={assignment.id}>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{assignment.title}</h3>
                          <AssignmentStatusBadge status={assignment.status} />
                        </div>
                        <div className="text-sm text-gray-600 space-y-1">
                          <p>
                            마감일: {format(new Date(assignment.dueDate), 'PPP p', { locale: ko })}
                          </p>
                          <p>점수 비중: {assignment.weight}%</p>
                          {assignment.submissionCount !== undefined && (
                            <p>제출: {assignment.submissionCount}건</p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditClick(assignment)}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          수정
                        </Button>
                        {assignment.status === 'draft' && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handlePublish(assignment.id)}
                            disabled={publishMutation.isPending}
                          >
                            <Send className="w-4 h-4 mr-1" />
                            게시
                          </Button>
                        )}
                        {assignment.status === 'published' && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleClose(assignment.id)}
                            disabled={closeMutation.isPending}
                          >
                            <Lock className="w-4 h-4 mr-1" />
                            마감
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewSubmissions(assignment.id)}
                        >
                          <FileText className="w-4 h-4 mr-1" />
                          제출물
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === 'create' ? '새 과제 만들기' : '과제 수정'}
            </DialogTitle>
          </DialogHeader>
          <AssignmentForm
            mode={dialogMode}
            courseId={resolvedParams.id}
            assignmentId={selectedAssignment?.id}
            defaultValues={selectedAssignment || undefined}
            onSuccess={handleFormSuccess}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
