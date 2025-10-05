import type { SupabaseClient } from '@supabase/supabase-js';
import { gradesErrorCodes, type GradesServiceError } from './error';
import type {
  MyGradesResponse,
  CourseGrade,
  AssignmentGrade,
} from './schema';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { calculateTotalScore } from '@/lib/utils/grade-calculator';
import { calculateProgress } from '@/lib/utils/progress-calculator';

const ENROLLMENTS_TABLE = 'enrollments';
const ASSIGNMENTS_TABLE = 'assignments';
const SUBMISSIONS_TABLE = 'submissions';

export const getMyGrades = async (
  client: SupabaseClient,
  userId: string
): Promise<HandlerResult<MyGradesResponse, GradesServiceError, unknown>> => {
  // 1. 수강 중인 코스 목록 조회
  const { data: enrollments, error: enrollError } = await client
    .from(ENROLLMENTS_TABLE)
    .select(
      `
      course_id,
      courses!inner(id, title, instructor_id, profiles!courses_instructor_id_fkey(name))
    `
    )
    .eq('user_id', userId);

  if (enrollError) {
    return failure(500, gradesErrorCodes.fetchFailed, enrollError.message);
  }

  if (!enrollments) {
    return success({ courses: [] });
  }

  // 2. 각 코스별 과제 및 제출물 조회
  const courseGrades: CourseGrade[] = [];

  for (const enrollment of enrollments) {
    const course = enrollment.courses as unknown as {
      id: string;
      title: string;
      instructor_id: string;
      profiles: { name: string };
    };
    if (!course) continue;

    // 과제 목록 조회
    const { data: assignments, error: assignError } = await client
      .from(ASSIGNMENTS_TABLE)
      .select('id, title, weight, due_date, status')
      .eq('course_id', course.id)
      .in('status', ['published', 'closed'])
      .order('due_date', { ascending: true });

    if (assignError || !assignments) {
      continue; // 에러 발생 시 해당 코스는 스킵
    }

    // 내 제출물 조회
    const assignmentIds = assignments.map((a) => a.id);
    const { data: submissions } = await client
      .from(SUBMISSIONS_TABLE)
      .select('assignment_id, is_late, status, score, feedback, submitted_at')
      .eq('user_id', userId)
      .in('assignment_id', assignmentIds);

    // 과제별 성적 매핑
    const assignmentGrades: AssignmentGrade[] = assignments.map((assignment) => {
      const submission = submissions?.find(
        (s) => s.assignment_id === assignment.id
      );

      let submissionStatus: AssignmentGrade['submissionStatus'] =
        'not_submitted';
      if (submission) {
        if (submission.status === 'graded') {
          submissionStatus = 'graded';
        } else if (submission.status === 'resubmission_required') {
          submissionStatus = 'resubmission_required';
        } else if (submission.is_late) {
          submissionStatus = 'late';
        } else {
          submissionStatus = 'submitted';
        }
      }

      return {
        assignmentId: assignment.id,
        assignmentTitle: assignment.title,
        weight: assignment.weight,
        dueDate: assignment.due_date,
        submissionStatus,
        isLate: submission?.is_late ?? false,
        score: submission?.score ?? null,
        feedback: submission?.feedback ?? null,
        submittedAt: submission?.submitted_at ?? null,
      };
    });

    // 총점 계산
    const totalScore = calculateTotalScore(
      assignmentGrades.map((ag) => ({
        score: ag.score,
        weight: ag.weight,
        status: ag.submissionStatus,
      }))
    );

    // 진행률 계산
    const totalAssignments = assignmentGrades.length;
    const submittedAssignments = assignmentGrades.filter(
      (ag) => ag.submissionStatus !== 'not_submitted'
    ).length;
    const progressPercentage = calculateProgress(
      totalAssignments,
      submittedAssignments
    );

    courseGrades.push({
      courseId: course.id,
      courseTitle: course.title,
      instructorName: course.profiles?.name ?? 'Unknown',
      assignments: assignmentGrades,
      totalScore,
      progress: {
        submitted: submittedAssignments,
        total: totalAssignments,
        percentage: progressPercentage,
      },
    });
  }

  return success({ courses: courseGrades });
};
