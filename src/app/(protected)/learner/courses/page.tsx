'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, BookOpen, Users, Loader2 } from 'lucide-react';
import { apiClient } from '@/lib/remote/api-client';

export default function LearnerCoursesPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: coursesData, isLoading, error } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const response = await apiClient.get('/courses');
      return response.data;
    },
  });

  const courses = coursesData?.data || [];

  const categoryLabels: Record<string, string> = {
    web: '웹 개발',
    mobile: '모바일',
    data: '데이터',
    ai: 'AI',
    design: '디자인',
    business: '비즈니스',
  };

  const difficultyLabels: Record<string, string> = {
    beginner: '초급',
    intermediate: '중급',
    advanced: '고급',
  };

  const filteredCourses = courses.filter((course: any) =>
    course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEnroll = (courseId: string) => {
    // TODO: 수강 신청 API 호출
    console.log('수강 신청:', courseId);
  };

  const handleViewDetails = (courseId: string) => {
    router.push(`/learner/courses/${courseId}`);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-red-500">강의 목록을 불러오는데 실패했습니다.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">강의 목록</h1>
        <p className="text-gray-600 mt-2">수강하고 싶은 강의를 선택하세요</p>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <Input
            type="text"
            placeholder="강의 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>전체 강의 ({filteredCourses.length}개)</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredCourses.length === 0 ? (
            <p className="text-gray-500">검색 결과가 없습니다.</p>
          ) : (
            <div className="space-y-4">
              {filteredCourses.map((course: any) => (
                <Card key={course.id}>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2">{course.title}</h3>
                        <p className="text-sm text-gray-600 mb-3">{course.description || ''}</p>
                        <div className="text-sm text-gray-600 space-y-1">
                          <p>
                            카테고리: {categoryLabels[course.category] || course.category} | 난이도: {difficultyLabels[course.difficulty] || course.difficulty}
                          </p>
                          <p>강사: {course.instructor_name}</p>
                          <p className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            수강생: {course.enrollment_count || 0}명
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewDetails(course.id)}
                        >
                          <BookOpen className="w-4 h-4 mr-1" />
                          상세보기
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleEnroll(course.id)}
                        >
                          수강신청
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
    </div>
  );
}
