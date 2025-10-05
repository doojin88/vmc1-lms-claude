'use client';

import type { AssignmentGrade } from '../backend/schema';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface FeedbackModalProps {
  assignment: AssignmentGrade;
  open: boolean;
  onClose: () => void;
}

export function FeedbackModal({ assignment, open, onClose }: FeedbackModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{assignment.assignmentTitle} - 피드백</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {assignment.submissionStatus === 'graded' && (
            <div>
              <p className="text-sm text-gray-600">점수</p>
              <p className="text-2xl font-bold">{assignment.score}점</p>
            </div>
          )}

          <div>
            <p className="text-sm text-gray-600 mb-2">피드백</p>
            <div className="p-4 bg-gray-50 rounded whitespace-pre-wrap">
              {assignment.feedback}
            </div>
          </div>

          {assignment.submissionStatus === 'resubmission_required' && (
            <div className="p-4 bg-orange-50 rounded">
              <p className="font-medium text-orange-800">재제출이 요청되었습니다</p>
              <p className="text-sm text-orange-700 mt-1">
                위 피드백을 참고하여 과제를 다시 제출해주세요
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button onClick={onClose}>닫기</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
