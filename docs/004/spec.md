# UC-004: 과제 제출

## Primary Actor
Learner (학습자)

## Precondition
- 사용자가 Learner 역할로 로그인된 상태
- 사용자가 해당 코스에 수강 등록되어 있음
- 과제가 published 상태
- 과제가 closed 상태가 아님

## Trigger
학습자가 과제 상세 페이지에서 "제출하기" 버튼 클릭

## Main Scenario

1. 학습자가 과제 상세 페이지에서 제출 폼 확인
2. 학습자가 Text 필드에 과제 내용 입력 (필수)
3. 학습자가 Link 필드에 관련 URL 입력 (선택)
4. 학습자가 "제출하기" 버튼 클릭
5. FE가 입력값 유효성 검증
6. FE가 BE로 제출 요청 전송
7. BE가 수강 등록 여부 검증
8. BE가 과제 상태 및 마감일 검증
9. BE가 재제출 허용 여부 확인
10. BE가 현재 시각과 마감일 비교
    - 마감일 전: is_late=false
    - 마감일 후 + allow_late=true: is_late=true
    - 마감일 후 + allow_late=false: 제출 차단
11. BE가 submissions 테이블에 제출 기록 생성/수정
12. BE가 제출 성공 응답 반환
13. FE가 "제출되었습니다" 메시지 표시
14. FE가 제출 상태 UI 업데이트

## Edge Cases

### E1: 텍스트 미입력
- **발생**: 필수 필드인 content_text 공백 또는 미입력
- **처리**: "과제 내용을 입력해주세요" 프론트엔드 검증 오류

### E2: 잘못된 URL 형식
- **발생**: content_link에 유효하지 않은 URL 입력
- **처리**: "올바른 URL 형식을 입력해주세요" 검증 오류

### E3: 마감일 이후 + 지각 불허
- **발생**: allow_late=false인 과제를 마감일 이후 제출 시도
- **처리**: "제출 기간이 종료되었습니다" 400 오류

### E4: 재제출 불가 과제에 재제출
- **발생**: allow_resubmit=false인 과제를 이미 제출한 학습자가 재제출 시도
- **처리**: "이미 제출한 과제는 수정할 수 없습니다" 400 오류

### E5: 마감된 과제 제출
- **발생**: status=closed인 과제에 제출 시도
- **처리**: "마감된 과제는 제출할 수 없습니다" 400 오류

### E6: 네트워크 오류
- **발생**: 제출 요청 중 네트워크 장애
- **처리**: "제출 중 오류가 발생했습니다. 다시 시도해주세요" 메시지

## Business Rules

### BR-001: 필수 입력값
- content_text는 필수 입력 (공백 불가)
- content_link는 선택 입력 (입력 시 URL 형식 검증)

### BR-002: 마감일 검증
- 현재 시각 < 마감일: 정상 제출 (is_late=false)
- 현재 시각 >= 마감일 + allow_late=true: 지각 제출 (is_late=true)
- 현재 시각 >= 마감일 + allow_late=false: 제출 차단

### BR-003: 재제출 정책
- allow_resubmit=true: 기존 submission 레코드 업데이트 (submitted_at 갱신)
- allow_resubmit=false: 기존 제출 존재 시 새로운 제출 차단

### BR-004: 제출 상태 관리
- 신규 제출: status='submitted'
- 재제출: status='submitted' (기존 채점 정보 초기화)
- 재제출 요청 받은 경우: status='resubmission_required' → 'submitted'로 변경

### BR-005: 지각 제출 표시
- is_late=true인 제출물은 UI에 별도 표시
- 강사는 지각 제출물을 구분하여 확인 가능

### BR-006: 과제 상태별 제출 제한
- published: 제출 가능
- draft: 제출 불가 (학습자에게 비노출)
- closed: 제출 불가 (채점만 가능)

## Sequence Diagram

```plantuml
@startuml
actor Learner
participant FE
participant BE
database Database

Learner -> FE: 과제 상세 페이지 진입
FE -> Learner: 제출 폼 표시

Learner -> FE: Text 필드 입력 (필수)
Learner -> FE: Link 필드 입력 (선택)
Learner -> FE: "제출하기" 버튼 클릭

FE -> FE: 입력값 검증\n(text 공백 검사, URL 형식 검증)

alt 입력값 검증 실패
    FE -> Learner: 검증 오류 메시지 표시
else 입력값 검증 성공
    FE -> BE: POST /api/submissions\n{assignment_id, content_text, content_link}

    BE -> Database: SELECT * FROM enrollments\nWHERE user_id={user_id} AND course_id={course_id}
    Database --> BE: 수강 등록 확인

    BE -> Database: SELECT * FROM assignments\nWHERE id={assignment_id}
    Database --> BE: 과제 정보 (due_date, allow_late, allow_resubmit, status)

    BE -> BE: 과제 상태 검증 (status != 'closed')
    BE -> BE: 마감일 검증 및 is_late 계산

    alt 제출 차단 조건
        alt 마감된 과제
            BE --> FE: 400 Bad Request\n"마감된 과제는 제출할 수 없습니다"
        else 마감일 이후 + allow_late=false
            BE --> FE: 400 Bad Request\n"제출 기간이 종료되었습니다"
        end
        FE -> Learner: 오류 메시지 표시
    else 제출 가능
        BE -> Database: SELECT * FROM submissions\nWHERE assignment_id={assignment_id}\nAND user_id={user_id}
        Database --> BE: 기존 제출 여부

        alt 재제출 시도 + allow_resubmit=false
            BE --> FE: 400 Bad Request\n"이미 제출한 과제는 수정할 수 없습니다"
            FE -> Learner: 오류 메시지 표시
        else 신규 제출 or 재제출 허용
            alt 재제출 (기존 제출 존재)
                BE -> Database: UPDATE submissions SET\ncontent_text={text}, content_link={link},\nis_late={is_late}, status='submitted',\nsubmitted_at=NOW()
            else 신규 제출
                BE -> Database: INSERT INTO submissions\n(assignment_id, user_id, content_text,\ncontent_link, is_late, status)
            end
            Database --> BE: 제출 완료

            BE --> FE: 201 Created {submission}
            FE -> Learner: "제출되었습니다" 메시지

            alt is_late = true
                FE -> Learner: "지각 제출되었습니다" 추가 안내
            end

            FE -> FE: 제출 상태 UI 업데이트
        end
    end
end
@enduml
```
