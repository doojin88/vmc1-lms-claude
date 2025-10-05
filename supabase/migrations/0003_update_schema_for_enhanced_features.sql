-- Migration: Update schema for enhanced LMS features
-- Description: 강사 프로필, 코스 평가, 약관 버전 관리 등 추가 기능 지원

BEGIN;

-- ============================================
-- 1. profiles 테이블 업데이트: 강사 자기소개 추가
-- ============================================
ALTER TABLE IF EXISTS public.profiles
ADD COLUMN IF NOT EXISTS bio TEXT;

COMMENT ON COLUMN public.profiles.bio IS '자기소개 (강사용)';

-- ============================================
-- 2. terms_agreements 테이블 업데이트: 약관 버전 관리
-- ============================================
ALTER TABLE IF EXISTS public.terms_agreements
ADD COLUMN IF NOT EXISTS terms_version TEXT NOT NULL DEFAULT '1.0';

COMMENT ON COLUMN public.terms_agreements.terms_version IS '약관 버전';

-- ============================================
-- 3. courses 테이블 업데이트: 커리큘럼, 평점, 필수 필드 추가
-- ============================================

-- 기존 NULL 값을 기본값으로 업데이트 (NOT NULL 제약 추가 전)
UPDATE public.courses
SET category = 'General'
WHERE category IS NULL;

UPDATE public.courses
SET difficulty = 'Beginner'
WHERE difficulty IS NULL;

-- category, difficulty를 NOT NULL로 변경
ALTER TABLE IF EXISTS public.courses
ALTER COLUMN category SET NOT NULL,
ALTER COLUMN difficulty SET NOT NULL;

-- 새로운 컬럼 추가
ALTER TABLE IF EXISTS public.courses
ADD COLUMN IF NOT EXISTS curriculum TEXT,
ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3,2) DEFAULT 0.00 CHECK (average_rating >= 0 AND average_rating <= 5),
ADD COLUMN IF NOT EXISTS total_ratings INTEGER DEFAULT 0;

COMMENT ON COLUMN public.courses.category IS '카테고리 (필수)';
COMMENT ON COLUMN public.courses.difficulty IS '난이도 (필수)';
COMMENT ON COLUMN public.courses.curriculum IS '커리큘럼 정보';
COMMENT ON COLUMN public.courses.average_rating IS '평균 평점 (0~5)';
COMMENT ON COLUMN public.courses.total_ratings IS '총 평가 수';

-- ============================================
-- 4. course_ratings 테이블 생성: 코스 평점 및 리뷰
-- ============================================
CREATE TABLE IF NOT EXISTS public.course_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(course_id, user_id)
);

COMMENT ON TABLE public.course_ratings IS '코스 평점 및 리뷰';
COMMENT ON COLUMN public.course_ratings.rating IS '평점 (1~5)';
COMMENT ON COLUMN public.course_ratings.review IS '리뷰 내용 (선택)';
COMMENT ON CONSTRAINT course_ratings_course_id_user_id_key ON public.course_ratings IS '사용자당 코스별 1회 평가만 허용';

-- ============================================
-- Indexes for course_ratings
-- ============================================
CREATE INDEX IF NOT EXISTS idx_course_ratings_course ON public.course_ratings(course_id);
CREATE INDEX IF NOT EXISTS idx_course_ratings_user ON public.course_ratings(user_id);

-- ============================================
-- Trigger: course_ratings의 updated_at 자동 갱신
-- ============================================
CREATE TRIGGER trigger_course_ratings_updated_at
  BEFORE UPDATE ON public.course_ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- Trigger function: 평점 업데이트 시 courses 테이블 자동 갱신
-- ============================================
CREATE OR REPLACE FUNCTION public.update_course_rating_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- course_ratings 테이블의 변경이 발생하면 courses 테이블의 평점 통계 업데이트
  UPDATE public.courses
  SET
    average_rating = (
      SELECT COALESCE(AVG(rating), 0.00)
      FROM public.course_ratings
      WHERE course_id = COALESCE(NEW.course_id, OLD.course_id)
    ),
    total_ratings = (
      SELECT COUNT(*)
      FROM public.course_ratings
      WHERE course_id = COALESCE(NEW.course_id, OLD.course_id)
    ),
    updated_at = NOW()
  WHERE id = COALESCE(NEW.course_id, OLD.course_id);

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION public.update_course_rating_stats() IS '평점 추가/수정/삭제 시 courses 테이블의 평점 통계 자동 갱신';

-- ============================================
-- Triggers: 평점 통계 자동 갱신
-- ============================================
CREATE TRIGGER trigger_course_ratings_insert_stats
  AFTER INSERT ON public.course_ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_course_rating_stats();

CREATE TRIGGER trigger_course_ratings_update_stats
  AFTER UPDATE ON public.course_ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_course_rating_stats();

CREATE TRIGGER trigger_course_ratings_delete_stats
  AFTER DELETE ON public.course_ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_course_rating_stats();

-- ============================================
-- Disable RLS for new table
-- ============================================
ALTER TABLE IF EXISTS public.course_ratings DISABLE ROW LEVEL SECURITY;

COMMIT;
