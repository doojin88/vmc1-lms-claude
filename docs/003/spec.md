# UC-003: 과제 상세 열람

## Primary Actor
Learner (학습자)

## Precondition
- 사용자가 Learner 역할로 로그인된 상태
- 사용자가 해당 코스에 수강 등록되어 있음
- 해당 코스에 published 상태의 과제가 존재

## Trigger
학습자가 내 코스 페이지에서 특정 과제를 클릭

## Main Scenario

1. 학습자가 내 코스 페이지 접근
2. FE가 BE에 수강 중인 코스 목록 요청
3. BE가 enrollments 기반으로 코스 목록 조회 및 반환
4. 학습자가 특정 코스 선택
5. FE가 해당 코스의 과제 목록 요청
6. BE가 published 상태 과제 목록 조회 및 반환
7. FE가 과제 목록 표시 (제목, 마감일, 상태)
8. 학습자가 특정 과제 클릭
9. FE가 과제 상세 정보 요청
10. BE가 과제 상세 정보 및 제출 현황 조회
11. BE가 수강 등록 여부 검증
12. BE가 과제 상세 데이터 반환
13. FE가 과제 상세 페이지 표시
    - 제목, 설명, 마감일, 점수 비중
    - 지각 허용 여부, 재제출 허용 여부
    - 제출 UI (text + link 입력란)
    - 과제 상태가 closed인 경우 제출 버튼 비활성화

## Edge Cases

### E1: 미등록 코스 과제 접근
- **발생**: 수강하지 않은 코스의 과제 URL 직접 접근
- **처리**: "수강 중인 코스가 아닙니다" 403 Forbidden 오류

### E2: 비공개 과제 접근
- **발생**: draft 상태 과제 URL 직접 접근 시도
- **처리**: "존재하지 않거나 접근할 수 없는 과제입니다" 404 오류

### E3: 미인증 사용자
- **발생**: 로그인하지 않은 상태에서 과제 접근
- **처리**: 로그인 페이지로 리다이렉트

### E4: Instructor 역할 접근
- **발생**: Instructor가 학습자용 과제 상세 페이지 접근
- **처리**: 강사용 과제 관리 페이지로 리다이렉트

### E5: 네트워크 오류
- **발생**: 과제 상세 조회 중 네트워크 장애
- **처리**: "일시적인 오류가 발생했습니다" 메시지

## Business Rules

### BR-001: 과제 공개 범위
- published 상태 과제만 학습자에게 노출
- draft 상태는 강사만 조회 가능

### BR-002: 수강 등록 검증
- 해당 코스에 enrollments 레코드가 있는 학습자만 접근 가능
- 미등록 학습자는 403 오류 반환

### BR-003: 과제 상태별 UI
- published + 마감일 전: 제출 버튼 활성화
- published + 마감일 후 + allow_late=true: 제출 버튼 활성화 (지각 안내)
- published + 마감일 후 + allow_late=false: 제출 불가 안내
- closed: 제출 버튼 비활성화

### BR-004: 제출 현황 표시
- 미제출: "제출하기" 버튼
- 제출 완료: 제출 내용 표시 + 재제출 허용 시 "재제출하기" 버튼
- 채점 완료: 점수 및 피드백 표시

### BR-005: 과제 정보 표시
- 마감일까지 남은 시간 표시 (D-3, D-1, D-day)
- 지각 허용 여부 아이콘 표시
- 재제출 허용 여부 아이콘 표시
- 점수 비중 표시 (전체 성적에서 차지하는 비율)

## Sequence Diagram

```plantuml
@startuml
actor Learner
participant FE
participant BE
database Database

Learner -> FE: 내 코스 페이지 접근
FE -> BE: GET /api/my-courses
BE -> Database: SELECT courses JOIN enrollments\nWHERE user_id={user_id}
Database --> BE: 수강 중인 코스 목록
BE --> FE: 200 OK {courses[]}
FE -> Learner: 코스 목록 표시

Learner -> FE: 특정 코스 선택
FE -> BE: GET /api/courses/{course_id}/assignments
BE -> Database: SELECT * FROM assignments\nWHERE course_id={course_id} AND status='published'
Database --> BE: 과제 목록
BE --> FE: 200 OK {assignments[]}
FE -> Learner: 과제 목록 표시

Learner -> FE: 특정 과제 클릭
FE -> BE: GET /api/assignments/{assignment_id}

BE -> Database: SELECT * FROM enrollments\nWHERE user_id={user_id} AND course_id={course_id}
Database --> BE: 수강 등록 여부

alt 미등록 학습자
    BE --> FE: 403 Forbidden\n"수강 중인 코스가 아닙니다"
    FE -> Learner: 오류 메시지 표시
else 등록된 학습자
    BE -> Database: SELECT * FROM assignments\nWHERE id={assignment_id} AND status='published'
    Database --> BE: 과제 상세 정보

    BE -> Database: SELECT * FROM submissions\nWHERE assignment_id={assignment_id}\nAND user_id={user_id}
    Database --> BE: 제출 현황

    BE --> FE: 200 OK {assignment, submission}
    FE -> Learner: 과제 상세 페이지 표시

    alt 과제 상태 = closed
        FE -> Learner: 제출 버튼 비활성화
    else 과제 상태 = published
        alt 마감일 전 or allow_late = true
            FE -> Learner: 제출 폼 활성화
        else 마감일 후 and allow_late = false
            FE -> Learner: "제출 기간이 종료되었습니다" 안내
        end
    end
end
@enduml
```
