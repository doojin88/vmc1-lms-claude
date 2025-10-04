# UC-005: 과제 채점 & 피드백

## Primary Actor
Instructor (강사)

## Precondition
- 사용자가 Instructor 역할로 로그인된 상태
- 사용자가 해당 코스의 소유자 (instructor_id = user_id)
- 과제가 생성되어 있고 하나 이상의 제출물이 존재

## Trigger
강사가 대시보드에서 특정 과제의 제출물 목록에 접근

## Main Scenario

1. 강사가 대시보드에서 본인 코스 목록 확인
2. 강사가 특정 코스 선택
3. FE가 해당 코스의 과제 목록 요청
4. BE가 과제 목록 및 제출물 통계 반환
5. 강사가 특정 과제 선택
6. FE가 해당 과제의 제출물 목록 요청
7. BE가 제출물 목록 조회 (학습자 정보 포함)
8. FE가 제출물 목록 표시 (이름, 제출일, 지각 여부, 상태)
9. 강사가 특정 제출물 선택
10. FE가 제출물 상세 표시 (텍스트, 링크)
11. 강사가 점수(0~100) 입력
12. 강사가 피드백(텍스트) 입력
13. 강사가 "채점 완료" 또는 "재제출 요청" 버튼 선택
14. FE가 BE로 채점 요청 전송
15. BE가 강사 권한 검증 (본인 코스인지 확인)
16. BE가 점수 범위 검증 (0~100)
17. BE가 submissions 테이블 업데이트
    - "채점 완료": status='graded', score, feedback 저장
    - "재제출 요청": status='resubmission_required', feedback 저장
18. BE가 채점 성공 응답 반환
19. FE가 "채점이 완료되었습니다" 메시지 표시
20. FE가 제출물 목록 갱신

## Edge Cases

### E1: 점수 범위 초과
- **발생**: 0 미만 또는 100 초과 점수 입력
- **처리**: "점수는 0~100 사이로 입력해주세요" 검증 오류

### E2: 피드백 미입력
- **발생**: 필수 필드인 피드백을 입력하지 않음
- **처리**: "피드백을 입력해주세요" 프론트엔드 검증 오류

### E3: 타인 코스 접근
- **발생**: 다른 강사의 코스 제출물에 채점 시도
- **처리**: "권한이 없습니다" 403 Forbidden 오류

### E4: 이미 채점된 제출물
- **발생**: status='graded'인 제출물 재채점 시도
- **처리**: 기존 점수/피드백 표시 후 덮어쓰기 허용 (재채점 가능)

### E5: 네트워크 오류
- **발생**: 채점 요청 중 네트워크 장애
- **처리**: "채점 중 오류가 발생했습니다. 다시 시도해주세요" 메시지

## Business Rules

### BR-001: 강사 권한 검증
- 해당 코스의 instructor_id와 현재 user_id 일치 여부 확인
- 타인 코스 제출물은 조회/채점 불가

### BR-002: 점수 범위 제한
- 0 이상 100 이하의 정수 또는 소수 (최대 2자리)
- NUMERIC(5,2) 타입으로 저장

### BR-003: 피드백 필수
- 채점 시 반드시 피드백(텍스트) 입력
- 빈 문자열 또는 공백만으로 구성된 피드백 불가

### BR-004: 상태 전환 규칙
- submitted → graded: 점수 입력 시
- submitted → resubmission_required: 재제출 요청 시
- graded → graded: 재채점 시 (점수/피드백 덮어쓰기)
- resubmission_required → submitted: 학습자 재제출 시

### BR-005: 재제출 요청
- 재제출 요청 시 score는 NULL로 유지
- 학습자는 재제출 가능 상태로 변경
- 재제출 후 다시 채점 필요

### BR-006: 제출물 목록 정렬
- 기본: 제출일 오름차순 (제출 순서)
- 필터: 미채점만 보기, 지각 제출만 보기 등

### BR-007: 학습자 알림
- 채점 완료 시 학습자에게 알림 (향후 구현)
- 재제출 요청 시 학습자에게 알림 (향후 구현)

## Sequence Diagram

```plantuml
@startuml
actor Instructor
participant FE
participant BE
database Database

Instructor -> FE: 대시보드 접근
FE -> BE: GET /api/instructor/courses
BE -> Database: SELECT * FROM courses\nWHERE instructor_id={user_id}
Database --> BE: 본인 코스 목록
BE --> FE: 200 OK {courses[]}
FE -> Instructor: 코스 목록 표시

Instructor -> FE: 특정 코스 선택
FE -> BE: GET /api/courses/{course_id}/assignments
BE -> Database: SELECT assignments, COUNT(submissions)\nWHERE course_id={course_id}
Database --> BE: 과제 목록 + 제출 통계
BE --> FE: 200 OK {assignments[]}
FE -> Instructor: 과제 목록 표시 (제출물 수 포함)

Instructor -> FE: 특정 과제 선택
FE -> BE: GET /api/assignments/{assignment_id}/submissions

BE -> Database: SELECT courses.instructor_id\nWHERE courses.id = (SELECT course_id FROM assignments\nWHERE id={assignment_id})
Database --> BE: 강사 권한 확인

alt 권한 없음
    BE --> FE: 403 Forbidden\n"권한이 없습니다"
    FE -> Instructor: 오류 메시지 표시
else 권한 있음
    BE -> Database: SELECT submissions JOIN profiles\nWHERE assignment_id={assignment_id}
    Database --> BE: 제출물 목록 (학습자 정보 포함)
    BE --> FE: 200 OK {submissions[]}
    FE -> Instructor: 제출물 목록 표시

    Instructor -> FE: 특정 제출물 선택
    FE -> Instructor: 제출물 상세 표시 (텍스트, 링크)

    Instructor -> FE: 점수 입력 (0~100)
    Instructor -> FE: 피드백 입력
    Instructor -> FE: "채점 완료" 또는 "재제출 요청" 선택

    FE -> FE: 입력값 검증\n(점수 범위, 피드백 공백 검사)

    alt 입력값 검증 실패
        FE -> Instructor: 검증 오류 메시지 표시
    else 입력값 검증 성공
        alt "채점 완료" 선택
            FE -> BE: PUT /api/submissions/{submission_id}/grade\n{score, feedback}
            BE -> Database: UPDATE submissions SET\nscore={score}, feedback={feedback},\nstatus='graded', updated_at=NOW()
        else "재제출 요청" 선택
            FE -> BE: PUT /api/submissions/{submission_id}/request-resubmit\n{feedback}
            BE -> Database: UPDATE submissions SET\nfeedback={feedback},\nstatus='resubmission_required',\nupdated_at=NOW()
        end

        Database --> BE: 업데이트 완료
        BE --> FE: 200 OK {submission}
        FE -> Instructor: "채점이 완료되었습니다" 메시지
        FE -> FE: 제출물 목록 갱신
    end
end
@enduml
```
