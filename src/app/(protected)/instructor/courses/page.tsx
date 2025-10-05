'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useInstructorCourses } from '@/features/course/hooks/useInstructorCourses';
import { usePublishCourse } from '@/features/course/hooks/usePublishCourse';
import { useArchiveCourse } from '@/features/course/hooks/useArchiveCourse';
import { useDeleteCourse } from '@/features/course/hooks/useDeleteCourse';
import { CourseForm } from '@/features/course/components/CourseForm';
import { CourseStatusBadge } from '@/features/course/components/CourseStatusBadge';
import type { InstructorCourseResponse } from '@/features/course/lib/dto';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Edit, Send, Archive, Trash2, Users } from 'lucide-react';

export default function InstructorCoursesPage() {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'update'>('create');
  const [selectedCourse, setSelectedCourse] = useState<InstructorCourseResponse | null>(null);

  const { data: courses, isLoading } = useInstructorCourses();
  const publishMutation = usePublishCourse();
  const archiveMutation = useArchiveCourse();
  const deleteMutation = useDeleteCourse();

  const handleCreateClick = () => {
    setDialogMode('create');
    setSelectedCourse(null);
    setDialogOpen(true);
  };

  const handleEditClick = (course: InstructorCourseResponse) => {
    setDialogMode('update');
    setSelectedCourse(course);
    setDialogOpen(true);
  };

  const handlePublish = async (courseId: string) => {
    await publishMutation.mutateAsync(courseId);
  };

  const handleArchive = async (courseId: string) => {
    await archiveMutation.mutateAsync(courseId);
  };

  const handleDelete = async (courseId: string) => {
    if (confirm('정말 이 코스를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
      await deleteMutation.mutateAsync(courseId);
    }
  };

  const handleViewCourse = (courseId: string) => {
    router.push(`/instructor/courses/${courseId}/assignments`);
  };

  const handleFormSuccess = () => {
    setDialogOpen(false);
    setSelectedCourse(null);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <p>로딩 중...</p>
      </div>
    );
  }

  const error = publishMutation.error || archiveMutation.error || deleteMutation.error;

  const categoryLabels = {
    web: '웹 개발',
    mobile: '모바일',
    data: '데이터',
    ai: 'AI',
    design: '디자인',
    business: '비즈니스',
  };

  const difficultyLabels = {
    beginner: '초급',
    intermediate: '중급',
    advanced: '고급',
  };

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">내 코스</h1>
          <p className="text-gray-600 mt-2">모든 코스를 관리합니다</p>
        </div>
        <Button onClick={handleCreateClick}>
          <Plus className="w-4 h-4 mr-2" />
          새 코스 만들기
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
          <CardTitle>코스 목록 ({Array.isArray(courses) ? courses.length : 0}개)</CardTitle>
        </CardHeader>
        <CardContent>
          {!courses || !Array.isArray(courses) || courses.length === 0 ? (
            <p className="text-gray-500">아직 코스가 없습니다.</p>
          ) : (
            <div className="space-y-4">
              {courses.map((course) => (
                <Card key={course.id}>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{course.title}</h3>
                          <CourseStatusBadge status={course.status} />
                        </div>
                        <div className="text-sm text-gray-600 space-y-1">
                          <p>
                            카테고리: {categoryLabels[course.category as keyof typeof categoryLabels]} | 난이도: {difficultyLabels[course.difficulty as keyof typeof difficultyLabels]}
                          </p>
                          <p className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            수강생: {course.enrollmentCount}명
                          </p>
                          {course.description && (
                            <p className="text-gray-500 line-clamp-2">{course.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditClick(course)}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          수정
                        </Button>
                        {course.status === 'draft' && (
                          <>
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handlePublish(course.id)}
                              disabled={publishMutation.isPending}
                            >
                              <Send className="w-4 h-4 mr-1" />
                              게시
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(course.id)}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              삭제
                            </Button>
                          </>
                        )}
                        {course.status === 'published' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleArchive(course.id)}
                            disabled={archiveMutation.isPending}
                          >
                            <Archive className="w-4 h-4 mr-1" />
                            보관
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewCourse(course.id)}
                        >
                          과제 관리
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
              {dialogMode === 'create' ? '새 코스 만들기' : '코스 수정'}
            </DialogTitle>
          </DialogHeader>
          <CourseForm
            mode={dialogMode}
            courseId={selectedCourse?.id}
            defaultValues={selectedCourse || undefined}
            onSuccess={handleFormSuccess}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
