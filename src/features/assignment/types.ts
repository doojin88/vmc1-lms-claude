export type AssignmentStatus = 'draft' | 'published' | 'closed';
export type SubmissionStatus = 'submitted' | 'graded' | 'resubmission_required';

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  dueDate: string;
  weight: number;
  allowLate: boolean;
  allowResubmit: boolean;
  status: AssignmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  userId: string;
  contentText: string;
  contentLink: string | null;
  isLate: boolean;
  status: SubmissionStatus;
  score: number | null;
  feedback: string | null;
  submittedAt: string;
}

export interface AssignmentDetail extends Assignment {
  submission: Submission | null;
}
