# Database Design

## 데이터플로우

### 1. 회원가입 & 온보딩
```
입력: email, password, role, name, phone
→ auth.users 생성 (Supabase Auth)
→ profiles 레코드 생성 (user_id, role, name, phone)
→ terms_agreements 레코드 생성 (user_id, agreed_at)
```

### 2. 코스 탐색 & 수강신청
```
조회: courses WHERE status='published'
입력: course_id, user_id
검증: enrollments에 중복 확인
→ enrollments 레코드 생성 (user_id, course_id, enrolled_at)
```

### 3. 과제 열람
```
조회: assignments WHERE course_id=? AND status='published'
검증: enrollments에서 본인 등록 확인
출력: assignment 상세 (title, description, due_date, weight, allow_late, allow_resubmit)
```

### 4. 과제 제출
```
입력: assignment_id, user_id, content_text, content_link
검증:
  - 마감일 vs 현재시각
  - assignment.allow_late
  - assignment.allow_resubmit → 기존 submissions 확인
→ submissions 레코드 생성/수정 (assignment_id, user_id, content_text, content_link, is_late, status='submitted')
```

### 5. 과제 채점 & 피드백
```
조회: submissions WHERE assignment_id=?
입력: submission_id, score, feedback
검증: course.instructor_id = 현재 user_id
→ submissions 업데이트 (score, feedback, status='graded' or 'resubmission_required')
```

### 6. Assignment 게시/마감
```
입력: course_id, title, description, due_date, weight, allow_late, allow_resubmit
→ assignments 레코드 생성 (status='draft')
게시: status → 'published'
마감: status → 'closed' (due_date 도래 시 자동 or 수동)
```

### 7. 성적 열람
```
조회: submissions JOIN assignments WHERE user_id=?
계산: SUM(score × weight) GROUP BY course_id
출력: 과제별 점수/상태 + 코스 총점
```

### 8. 코스 생성 & 관리
```
입력: instructor_id, title, description, category, difficulty, curriculum
검증: category, difficulty 필수 입력
→ courses 레코드 생성 (status='draft')
게시: status → 'published' (학습자에게 노출)
보관: status → 'archived' (수강신청 불가)
```

### 9. 코스 평가
```
입력: course_id, user_id, rating (1~5), review
검증: enrollments에서 수강 확인, 중복 평가 확인
→ course_ratings 레코드 생성
→ courses.average_rating, courses.total_ratings 업데이트
```

---

## 데이터베이스 스키마

### ERD 개요
```
auth.users (Supabase Auth)
    ↓
profiles (사용자 프로필)
    ├→ terms_agreements (약관 동의)
    ├→ courses (강사가 생성한 코스)
    │   ├→ course_ratings (코스 평점)
    │   └→ assignments (코스별 과제)
    │        ↓
    │   submissions (과제 제출물)
    └→ enrollments (학습자 수강신청)
```

---

### 1. profiles
사용자 프로필 및 역할 정보

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK, FK → auth.users | 사용자 ID |
| role | TEXT | NOT NULL, CHECK | 'learner' or 'instructor' |
| name | TEXT | NOT NULL | 사용자 이름 |
| phone | TEXT | NOT NULL | 휴대폰번호 |
| bio | TEXT | | 자기소개 (강사용) |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | 생성일시 |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | 수정일시 |

---

### 2. terms_agreements
약관 동의 이력

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK | 약관동의 ID |
| user_id | UUID | FK → profiles(id), NOT NULL | 사용자 ID |
| terms_version | TEXT | NOT NULL, DEFAULT '1.0' | 약관 버전 |
| agreed_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 동의 일시 |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | 생성일시 |

---

### 3. courses
코스 정보

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK | 코스 ID |
| instructor_id | UUID | FK → profiles(id), NOT NULL | 강사 ID |
| title | TEXT | NOT NULL | 코스 제목 |
| description | TEXT | | 코스 설명 |
| category | TEXT | NOT NULL | 카테고리 (필수) |
| difficulty | TEXT | NOT NULL | 난이도 (필수) |
| curriculum | TEXT | | 커리큘럼 정보 |
| average_rating | NUMERIC(3,2) | DEFAULT 0.00, CHECK (0~5) | 평균 평점 |
| total_ratings | INTEGER | DEFAULT 0 | 총 평가 수 |
| status | TEXT | NOT NULL, CHECK, DEFAULT 'draft' | 'draft', 'published', 'archived' |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | 생성일시 |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | 수정일시 |

**정책**
- `published` 상태만 학습자에게 노출
- instructor_id는 본인 소유 코스 검증에 사용
- category, difficulty는 필수 입력 항목

---

### 4. enrollments
수강신청 정보

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK | 수강신청 ID |
| user_id | UUID | FK → profiles(id), NOT NULL | 학습자 ID |
| course_id | UUID | FK → courses(id), NOT NULL | 코스 ID |
| enrolled_at | TIMESTAMPTZ | DEFAULT NOW() | 수강신청 일시 |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | 생성일시 |

**제약조건**
- UNIQUE(user_id, course_id): 중복 수강신청 방지

---

### 5. assignments
과제 정보

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK | 과제 ID |
| course_id | UUID | FK → courses(id), NOT NULL | 코스 ID |
| title | TEXT | NOT NULL | 과제 제목 |
| description | TEXT | | 과제 설명 |
| due_date | TIMESTAMPTZ | NOT NULL | 마감일 |
| weight | NUMERIC(5,2) | NOT NULL, CHECK (0~100) | 점수 비중 (%) |
| allow_late | BOOLEAN | NOT NULL, DEFAULT FALSE | 지각 제출 허용 여부 |
| allow_resubmit | BOOLEAN | NOT NULL, DEFAULT FALSE | 재제출 허용 여부 |
| status | TEXT | NOT NULL, CHECK, DEFAULT 'draft' | 'draft', 'published', 'closed' |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | 생성일시 |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | 수정일시 |

**정책**
- `published` 상태만 학습자에게 노출
- `closed` 상태에서는 제출 불가, 채점만 가능
- 마감일 이후 자동으로 `closed` 전환 (또는 수동 마감)

---

### 6. submissions
과제 제출물 및 채점 정보

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK | 제출물 ID |
| assignment_id | UUID | FK → assignments(id), NOT NULL | 과제 ID |
| user_id | UUID | FK → profiles(id), NOT NULL | 학습자 ID |
| content_text | TEXT | NOT NULL | 제출 내용 (텍스트) |
| content_link | TEXT | | 제출 링크 (선택) |
| is_late | BOOLEAN | NOT NULL, DEFAULT FALSE | 지각 제출 여부 |
| status | TEXT | NOT NULL, CHECK, DEFAULT 'submitted' | 'submitted', 'graded', 'resubmission_required' |
| score | NUMERIC(5,2) | CHECK (0~100) | 점수 |
| feedback | TEXT | | 피드백 |
| submitted_at | TIMESTAMPTZ | DEFAULT NOW() | 제출 일시 |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | 생성일시 |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | 수정일시 |

**정책**
- 마감일 전 제출: `status='submitted'`, `is_late=false`
- 마감일 후 제출 (allow_late=true): `status='submitted'`, `is_late=true`
- 마감일 후 제출 (allow_late=false): 제출 차단
- 재제출 (allow_resubmit=true): 기존 레코드 업데이트 또는 새 버전 생성
- 재제출 (allow_resubmit=false): 최초 1회만 허용
- 채점 완료: `status='graded'`, score/feedback 입력
- 재제출 요청: `status='resubmission_required'`

---

### 7. course_ratings
코스 평점 및 리뷰

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK | 평가 ID |
| course_id | UUID | FK → courses(id), NOT NULL | 코스 ID |
| user_id | UUID | FK → profiles(id), NOT NULL | 평가자 ID |
| rating | INTEGER | NOT NULL, CHECK (1~5) | 평점 (1-5점) |
| review | TEXT | | 리뷰 내용 (선택) |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | 생성일시 |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | 수정일시 |

**제약조건**
- UNIQUE(course_id, user_id): 사용자당 코스별 1회 평가만 허용

**정책**
- 평가 후 courses.average_rating, courses.total_ratings 자동 업데이트
- 수강 중인 학습자만 평가 가능 (enrollments 확인)

---

## 인덱스

### 성능 최적화를 위한 인덱스

```sql
-- 코스 조회 최적화
CREATE INDEX idx_courses_status ON courses(status);
CREATE INDEX idx_courses_instructor ON courses(instructor_id);

-- 수강신청 조회 최적화
CREATE INDEX idx_enrollments_user ON enrollments(user_id);
CREATE INDEX idx_enrollments_course ON enrollments(course_id);

-- 과제 조회 최적화
CREATE INDEX idx_assignments_course ON assignments(course_id);
CREATE INDEX idx_assignments_status ON assignments(status);

-- 제출물 조회 최적화
CREATE INDEX idx_submissions_assignment ON submissions(assignment_id);
CREATE INDEX idx_submissions_user ON submissions(user_id);
CREATE INDEX idx_submissions_status ON submissions(status);

-- 평점 조회 최적화
CREATE INDEX idx_course_ratings_course ON course_ratings(course_id);
CREATE INDEX idx_course_ratings_user ON course_ratings(user_id);
```

---

## 트리거

### updated_at 자동 갱신

모든 테이블의 `updated_at` 컬럼은 레코드 수정 시 자동으로 현재 시각으로 업데이트됩니다.

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

각 테이블에 트리거 적용:
- profiles
- courses
- assignments
- submissions
- course_ratings

---

## 데이터 무결성 규칙

### 1. 역할 기반 접근 제어
- **Learner**: 수강신청, 과제 제출, 성적 열람
- **Instructor**: 코스 생성/관리, 과제 생성/게시, 채점

### 2. 상태 전이 규칙

**코스 상태**
- draft → published → archived
- published 상태만 학습자에게 노출

**과제 상태**
- draft → published → closed
- published 상태만 제출 가능
- closed 상태는 제출 불가, 채점만 가능

**제출물 상태**
- submitted → graded
- submitted → resubmission_required → submitted → graded

### 3. 비즈니스 규칙
- 중복 수강신청 불가 (UNIQUE 제약)
- 점수 범위: 0~100 (CHECK 제약)
- 점수 비중 합계: 코스별 assignments의 weight 합이 100이 되도록 관리 (애플리케이션 레벨)
- 마감일 검증: 제출 시점과 due_date 비교 (애플리케이션 레벨)

---

## 쿼리 예시

### 1. 코스 목록 조회 (published만)
```sql
SELECT * FROM courses
WHERE status = 'published'
ORDER BY created_at DESC;
```

### 2. 특정 코스의 수강생 목록
```sql
SELECT p.id, p.name, p.phone, e.enrolled_at
FROM enrollments e
JOIN profiles p ON e.user_id = p.id
WHERE e.course_id = :course_id
ORDER BY e.enrolled_at DESC;
```

### 3. 학습자의 과제 제출 현황
```sql
SELECT a.title, a.due_date, a.weight, s.status, s.score, s.is_late
FROM assignments a
LEFT JOIN submissions s ON a.id = s.assignment_id AND s.user_id = :user_id
WHERE a.course_id = :course_id AND a.status = 'published'
ORDER BY a.due_date ASC;
```

### 4. 코스별 총점 계산
```sql
SELECT
  c.id AS course_id,
  c.title AS course_title,
  SUM(s.score * a.weight / 100) AS total_score
FROM courses c
JOIN assignments a ON c.id = a.course_id
JOIN submissions s ON a.id = s.assignment_id
WHERE s.user_id = :user_id AND s.status = 'graded'
GROUP BY c.id, c.title;
```

### 5. 강사의 채점 대기 목록
```sql
SELECT
  a.title AS assignment_title,
  p.name AS student_name,
  s.submitted_at,
  s.is_late
FROM submissions s
JOIN assignments a ON s.assignment_id = a.id
JOIN courses c ON a.course_id = c.id
JOIN profiles p ON s.user_id = p.id
WHERE c.instructor_id = :instructor_id
  AND s.status = 'submitted'
ORDER BY s.submitted_at ASC;
```

### 6. 코스 상세 조회 (강사 정보 포함)
```sql
SELECT
  c.id,
  c.title,
  c.description,
  c.category,
  c.difficulty,
  c.curriculum,
  c.average_rating,
  c.total_ratings,
  c.status,
  p.name AS instructor_name,
  p.bio AS instructor_bio
FROM courses c
JOIN profiles p ON c.instructor_id = p.id
WHERE c.id = :course_id;
```

### 7. 코스 평균 평점 계산 및 업데이트
```sql
-- 평점 계산
SELECT
  course_id,
  AVG(rating) AS avg_rating,
  COUNT(*) AS total_count
FROM course_ratings
WHERE course_id = :course_id
GROUP BY course_id;

-- 코스 테이블 업데이트
UPDATE courses
SET
  average_rating = (SELECT AVG(rating) FROM course_ratings WHERE course_id = :course_id),
  total_ratings = (SELECT COUNT(*) FROM course_ratings WHERE course_id = :course_id),
  updated_at = NOW()
WHERE id = :course_id;
```

### 8. 평점이 높은 코스 목록
```sql
SELECT
  c.id,
  c.title,
  c.category,
  c.difficulty,
  c.average_rating,
  c.total_ratings,
  p.name AS instructor_name
FROM courses c
JOIN profiles p ON c.instructor_id = p.id
WHERE c.status = 'published'
  AND c.total_ratings > 0
ORDER BY c.average_rating DESC, c.total_ratings DESC
LIMIT 10;
```
