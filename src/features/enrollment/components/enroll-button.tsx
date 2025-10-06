'use client';

import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import { useMyCourses } from '@/features/course/hooks/useMyCourses';
import { useEnroll } from '../hooks/useEnroll';

interface EnrollButtonProps {
  courseId: string;
}

export const EnrollButton = ({ courseId }: EnrollButtonProps) => {
  const { user } = useCurrentUser();
  const isLearner = user?.role === 'learner';

  // 학습자인 경우에만 수강 중인 강의 목록 조회
  const { data: myCourses } = useMyCourses({ enabled: isLearner });
  const enroll = useEnroll();
  const { toast } = useToast();

  const isEnrolled = isLearner && (myCourses?.some((course) => course.id === courseId) ?? false);
  const isDisabled = !user || !isLearner || enroll.isPending || isEnrolled;

  const handleEnroll = () => {
    if (!user) {
      toast({
        title: '로그인 필요',
        description: '수강신청하려면 로그인이 필요합니다.',
        variant: 'destructive',
      });
      return;
    }

    if (!isLearner) {
      toast({
        title: '권한 없음',
        description: '학습자 계정만 수강신청할 수 있습니다.',
        variant: 'destructive',
      });
      return;
    }

    enroll.mutate(courseId, {
      onSuccess: () => {
        toast({
          title: '수강신청 완료',
          description: '수강신청이 완료되었습니다.',
        });
      },
      onError: (error) => {
        toast({
          title: '수강신청 실패',
          description: error.message,
          variant: 'destructive',
        });
      },
    });
  };

  const getTooltipText = () => {
    if (!user) return '로그인이 필요합니다';
    if (!isLearner) return '학습자만 수강신청할 수 있습니다';
    if (isEnrolled) return '이미 수강중인 강의입니다';
    return undefined;
  };

  const getButtonText = () => {
    if (enroll.isPending) return '처리 중...';
    if (isEnrolled) return '수강중';
    return '수강신청';
  };

  return (
    <Button
      onClick={handleEnroll}
      disabled={isDisabled}
      title={getTooltipText()}
      variant={isEnrolled ? 'secondary' : 'default'}
    >
      {getButtonText()}
    </Button>
  );
};
