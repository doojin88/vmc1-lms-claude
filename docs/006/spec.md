# UC-006: Assignment 게시/마감

## Primary Actor
Instructor (강사)

## Precondition
- 사용자가 Instructor 역할로 로그인된 상태
- 사용자가 코스를 하나 이상 소유하고 있음

## Trigger
강사가 대시보드에서 "새 과제 만들기" 버튼 클릭 또는 기존 과제 수정

## Main Scenario

### 과제 생성 및 게시
1. 강사가 대시보드에서 본인 코스 선택
2. 강사가 "새 과제 만들기" 버튼 클릭
3. FE가 과제 생성 폼 표시
4. 강사가 과제 정보 입력
   - 제목 (필수)
   - 설명 (선택)
   - 마감일 (필수)
   - 점수 비중 (0~100, 필수)
   - 지각 제출 허용 여부 (체크박스)
   - 재제출 허용 여부 (체크박스)
5. 강사가 "임시저장" 또는 "게시하기" 선택
6. FE가 입력값 검증 및 BE로 전송
7. BE가 강사 권한 검증
8. BE가 assignments 테이블에 레코드 생성
   - "임시저장": status='draft'
   - "게시하기": status='published'
9. BE가 생성 성공 응답 반환
10. FE가 과제 목록으로 리다이렉트

### 과제 마감
11. 마감일 도래 시 시스템이 자동으로 status='closed' 전환 (배치 작업)
12. 또는 강사가 수동으로 "마감하기" 버튼 클릭
13. BE가 status='closed'로 변경
14. FE가 학습자 화면에서 제출 버튼 비활성화

## Edge Cases

### E1: 필수 입력값 누락
- **발생**: 제목, 마감일, 점수 비중 미입력
- **처리**: "필수 항목을 입력해주세요" 검증 오류

### E2: 잘못된 점수 비중
- **발생**: 0 미만 또는 100 초과 비중 입력
- **처리**: "점수 비중은 0~100 사이로 입력해주세요" 검증 오류

### E3: 과거 마감일 설정
- **발생**: 현재 시각보다 이전 시점을 마감일로 설정
- **처리**: "마감일은 현재 시각 이후로 설정해주세요" 검증 오류

### E4: 타인 코스에 과제 생성
- **발생**: 다른 강사의 코스에 과제 생성 시도
- **처리**: "권한이 없습니다" 403 Forbidden 오류

### E5: 게시된 과제 삭제 시도
- **발생**: published 또는 closed 상태 과제 삭제
- **처리**: "게시되거나 마감된 과제는 삭제할 수 없습니다" 400 오류

### E6: 네트워크 오류
- **발생**: 과제 생성/수정 중 네트워크 장애
- **처리**: "일시적인 오류가 발생했습니다. 다시 시도해주세요" 메시지

## Business Rules

### BR-001: 과제 상태 전이
- draft → published: 게시하기 클릭 시
- published → closed: 마감일 도래 또는 수동 마감
- draft → deleted: 임시저장 상태에서만 삭제 가능
- 역방향 전이 불가 (published → draft 불가)

### BR-002: 필수 입력값
- 제목, 마감일, 점수 비중은 필수
- 설명은 선택 (권장)
- 지각/재제출 허용 여부는 기본값 false

### BR-003: 점수 비중 관리
- 각 과제의 비중은 0~100 범위
- 코스 내 모든 과제 비중 합계 = 100 권장 (강제 아님)
- 비중 합계가 100이 아닐 경우 경고 메시지 표시

### BR-004: 마감일 자동 처리
- 매 시간 또는 매일 배치 작업으로 마감일 검사
- 마감일 <= 현재 시각인 과제는 자동으로 closed 전환
- 수동 마감: 강사가 원하는 시점에 마감 가능

### BR-005: 게시 후 수정 제한
- published/closed 상태에서는 제목, 마감일, 비중 수정 불가
- 설명, 지각/재제출 허용 여부는 수정 가능
- 수정 시 변경 이력 기록 (향후 구현)

### BR-006: 마감 후 처리
- closed 상태에서는 신규 제출 불가
- 기존 제출물 채점은 계속 가능
- 재제출 요청 불가

## Sequence Diagram

```plantuml
@startuml
actor Instructor
participant FE
participant BE
database Database

== 과제 생성 ==
Instructor -> FE: 대시보드에서 코스 선택
Instructor -> FE: "새 과제 만들기" 클릭
FE -> Instructor: 과제 생성 폼 표시

Instructor -> FE: 제목, 설명, 마감일, 비중 입력
Instructor -> FE: 지각/재제출 허용 여부 선택
Instructor -> FE: "임시저장" 또는 "게시하기" 선택

FE -> FE: 입력값 검증\n(필수값, 비중 범위, 마감일 검증)

alt 입력값 검증 실패
    FE -> Instructor: 검증 오류 메시지 표시
else 입력값 검증 성공
    alt "임시저장" 선택
        FE -> BE: POST /api/assignments\n{course_id, title, ..., status='draft'}
    else "게시하기" 선택
        FE -> BE: POST /api/assignments\n{course_id, title, ..., status='published'}
    end

    BE -> Database: SELECT instructor_id FROM courses\nWHERE id={course_id}
    Database --> BE: 강사 권한 확인

    alt 권한 없음
        BE --> FE: 403 Forbidden
        FE -> Instructor: "권한이 없습니다" 메시지
    else 권한 있음
        BE -> Database: INSERT INTO assignments\n(course_id, title, description, due_date,\nweight, allow_late, allow_resubmit, status)
        Database --> BE: 과제 생성 완료

        BE --> FE: 201 Created {assignment}
        FE -> Instructor: 과제 목록으로 리다이렉트

        opt status = 'published'
            FE -> Instructor: "과제가 게시되었습니다" 메시지
        end
    end
end

== 과제 마감 ==
alt 자동 마감 (배치 작업)
    participant BatchJob
    BatchJob -> Database: SELECT * FROM assignments\nWHERE status='published'\nAND due_date <= NOW()
    Database --> BatchJob: 마감 대상 과제 목록
    loop 각 과제
        BatchJob -> Database: UPDATE assignments\nSET status='closed'\nWHERE id={assignment_id}
        Database --> BatchJob: 마감 처리 완료
    end
else 수동 마감
    Instructor -> FE: 과제 목록에서 "마감하기" 클릭
    FE -> BE: PUT /api/assignments/{assignment_id}/close

    BE -> Database: SELECT instructor_id FROM courses c\nJOIN assignments a ON c.id = a.course_id\nWHERE a.id={assignment_id}
    Database --> BE: 강사 권한 확인

    alt 권한 있음
        BE -> Database: UPDATE assignments\nSET status='closed'\nWHERE id={assignment_id}
        Database --> BE: 마감 처리 완료
        BE --> FE: 200 OK {assignment}
        FE -> Instructor: "과제가 마감되었습니다" 메시지
    else 권한 없음
        BE --> FE: 403 Forbidden
        FE -> Instructor: "권한이 없습니다" 메시지
    end
end
@enduml
```
