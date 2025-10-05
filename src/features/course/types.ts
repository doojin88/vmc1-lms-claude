export type CourseStatus = 'draft' | 'published' | 'archived';
export type CourseCategory = 'web' | 'mobile' | 'data' | 'ai' | 'design' | 'business';
export type CourseDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface Course {
  id: string;
  instructorId: string;
  instructorName: string;
  title: string;
  description: string | null;
  category: string | null;
  difficulty: string | null;
  status: CourseStatus;
  enrollmentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseFilters {
  q?: string;
  category?: CourseCategory[];
  difficulty?: CourseDifficulty[];
  sortBy?: 'latest' | 'popular';
}
