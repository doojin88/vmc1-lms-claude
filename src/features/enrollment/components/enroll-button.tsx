'use client';

import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import { useEnroll } from '../hooks/useEnroll';

interface EnrollButtonProps {
  courseId: string;
}

export const EnrollButton = ({ courseId }: EnrollButtonProps) => {
  const { user } = useCurrentUser();
  const enroll = useEnroll();
  const { toast } = useToast();

  const handleEnroll = () => {
    if (!user) {
      toast({
        title: '로그인 필요',
        description: '수강신청하려면 로그인이 필요합니다.',
        variant: 'destructive',
      });
      return;
    }

    if (user.role !== 'learner') {
      toast({
        title: '권한 없음',
        description: '강사 계정은 수강신청할 수 없습니다.',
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

  return (
    <Button onClick={handleEnroll} disabled={enroll.isPending}>
      {enroll.isPending ? '처리 중...' : '수강신청'}
    </Button>
  );
};
