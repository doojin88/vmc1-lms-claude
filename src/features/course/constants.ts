import type { CourseStatus, CourseCategory, CourseDifficulty } from './types';

export const COURSE_STATUSES: CourseStatus[] = ['draft', 'published', 'archived'];

export const COURSE_CATEGORIES: { value: CourseCategory; label: string }[] = [
  { value: 'web', label: '웹 개발' },
  { value: 'mobile', label: '모바일 개발' },
  { value: 'data', label: '데이터 사이언스' },
  { value: 'ai', label: '인공지능' },
  { value: 'design', label: '디자인' },
  { value: 'business', label: '비즈니스' },
];

export const COURSE_DIFFICULTIES: { value: CourseDifficulty; label: string }[] = [
  { value: 'beginner', label: '초급' },
  { value: 'intermediate', label: '중급' },
  { value: 'advanced', label: '고급' },
];

export const COURSE_SORT_OPTIONS = [
  { value: 'latest', label: '최신순' },
  { value: 'popular', label: '인기순' },
] as const;
