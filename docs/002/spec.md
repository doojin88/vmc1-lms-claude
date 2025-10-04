# UC-002: 코스 탐색 & 수강신청

## Primary Actor
Learner (학습자)

## Precondition
- 사용자가 Learner 역할로 로그인된 상태
- 시스템에 하나 이상의 published 상태 코스가 존재

## Trigger
학습자가 코스 카탈로그 페이지에 접근

## Main Scenario

1. 학습자가 코스 카탈로그 페이지 접근
2. FE가 BE에 코스 목록 요청
3. BE가 Database에서 published 상태 코스 조회
4. BE가 코스 목록을 FE로 반환
5. FE가 코스 카드 목록을 표시
6. 학습자가 검색어 입력 또는 필터(카테고리, 난이도) 선택 (선택사항)
7. FE가 필터링된 코스 목록 표시
8. 학습자가 특정 코스 카드 클릭
9. FE가 코스 상세 페이지 표시
10. 학습자가 "수강신청" 버튼 클릭
11. FE가 BE로 수강신청 요청 전송
12. BE가 중복 신청 여부 확인
13. BE가 enrollments 테이블에 수강신청 기록 생성
14. FE가 "수강신청 완료" 메시지 표시
15. FE가 학습자 대시보드로 리다이렉트

## Edge Cases

### E1: 중복 수강신청
- **발생**: 이미 수강 중인 코스에 재신청 시도
- **처리**: "이미 수강 중인 코스입니다" 오류 메시지 표시

### E2: 비공개 코스 접근
- **발생**: URL 직접 입력으로 draft/archived 코스 접근 시도
- **처리**: "존재하지 않거나 접근할 수 없는 코스입니다" 404 오류

### E3: 미인증 사용자
- **발생**: 로그인하지 않은 상태에서 수강신청 시도
- **처리**: 로그인 페이지로 리다이렉트

### E4: Instructor 역할 수강신청
- **발생**: Instructor 계정으로 수강신청 시도
- **처리**: "강사 계정은 수강신청할 수 없습니다" 오류 메시지

### E5: 네트워크 오류
- **발생**: 수강신청 요청 중 네트워크 장애
- **처리**: "일시적인 오류가 발생했습니다. 다시 시도해주세요" 메시지

## Business Rules

### BR-001: 코스 공개 상태
- published 상태 코스만 카탈로그에 노출
- draft, archived 상태는 학습자에게 비공개

### BR-002: 중복 수강 금지
- 동일 사용자는 동일 코스를 중복 수강할 수 없음
- UNIQUE(user_id, course_id) 제약으로 보장

### BR-003: 역할 제한
- Learner 역할만 수강신청 가능
- Instructor는 본인 코스 관리만 가능

### BR-004: 검색 및 필터
- 검색: 코스 제목, 설명에서 키워드 검색
- 필터: 카테고리, 난이도 다중 선택 가능
- 정렬: 최신순(created_at DESC), 인기순(enrollments count DESC)

### BR-005: 수강신청 즉시 반영
- 수강신청 완료 즉시 학습자 대시보드에 표시
- 별도 승인 절차 없음

## Sequence Diagram

```plantuml
@startuml
actor Learner
participant FE
participant BE
database Database

Learner -> FE: 코스 카탈로그 접근
FE -> BE: GET /api/courses?status=published
BE -> Database: SELECT * FROM courses\nWHERE status='published'
Database --> BE: 코스 목록 반환
BE --> FE: 200 OK {courses[]}
FE -> Learner: 코스 카드 목록 표시

opt 검색/필터 사용
    Learner -> FE: 검색어 입력 또는 필터 선택
    FE -> BE: GET /api/courses?q=keyword&category=...
    BE -> Database: 필터 조건으로 코스 조회
    Database --> BE: 필터링된 목록
    BE --> FE: 200 OK {courses[]}
    FE -> Learner: 필터링된 코스 표시
end

Learner -> FE: 코스 카드 클릭
FE -> BE: GET /api/courses/{course_id}
BE -> Database: SELECT * FROM courses\nWHERE id={course_id} AND status='published'
Database --> BE: 코스 상세 정보
BE --> FE: 200 OK {course}
FE -> Learner: 코스 상세 페이지 표시

Learner -> FE: "수강신청" 버튼 클릭
FE -> BE: POST /api/enrollments\n{course_id}

BE -> Database: SELECT * FROM enrollments\nWHERE user_id={user_id} AND course_id={course_id}
Database --> BE: 기존 수강 여부

alt 이미 수강 중
    BE --> FE: 409 Conflict\n"이미 수강 중인 코스입니다"
    FE -> Learner: 오류 메시지 표시
else 신규 수강신청
    BE -> Database: INSERT INTO enrollments\n(user_id, course_id)
    Database --> BE: 수강신청 완료
    BE --> FE: 201 Created {enrollment}
    FE -> Learner: "수강신청 완료" 메시지
    FE -> Learner: 학습자 대시보드로 이동
end
@enduml
```
