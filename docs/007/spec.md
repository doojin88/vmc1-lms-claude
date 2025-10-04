# UC-007: 성적 & 피드백 열람

## Primary Actor
Learner (학습자)

## Precondition
- 사용자가 Learner 역할로 로그인된 상태
- 사용자가 하나 이상의 코스에 수강 등록되어 있음
- 과제 제출 및 채점이 완료된 이력이 존재

## Trigger
학습자가 성적 페이지 또는 대시보드에 접근

## Main Scenario

1. 학습자가 성적 페이지 또는 대시보드 접근
2. FE가 BE에 성적 정보 요청
3. BE가 본인의 제출물 및 채점 정보 조회
4. BE가 과제별 정보와 제출 상태를 결합
5. BE가 코스별 총점 계산
   - 각 과제 점수 × 비중(weight) 합산
   - 미채점 과제는 총점 계산에서 제외
6. BE가 성적 데이터 반환
7. FE가 성적 페이지 표시
   - 코스별 섹션으로 구분
   - 각 코스의 총점 표시
   - 과제별 상세 정보 표시
     - 과제명, 점수, 비중, 상태
     - 지각 여부 아이콘
     - 피드백 내용
     - 재제출 요청 여부

## Edge Cases

### E1: 미제출 과제
- **발생**: 제출하지 않은 과제가 존재
- **처리**: "미제출" 상태 표시, 점수 "-" 표시

### E2: 채점 대기 중
- **발생**: 제출했으나 아직 채점되지 않은 과제
- **처리**: "채점 대기 중" 상태 표시, 점수 "-" 표시

### E3: 재제출 요청받음
- **발생**: 강사가 재제출 요청한 과제
- **처리**: "재제출 요청" 상태 표시, 피드백 강조, 재제출 버튼 활성화

### E4: 전체 미채점
- **발생**: 모든 과제가 미채점 상태
- **처리**: 총점 "계산 불가" 표시, "아직 채점된 과제가 없습니다" 안내

### E5: 네트워크 오류
- **발생**: 성적 조회 중 네트워크 장애
- **처리**: "일시적인 오류가 발생했습니다. 다시 시도해주세요" 메시지

## Business Rules

### BR-001: 본인 정보만 조회
- user_id 기반으로 본인의 제출물만 조회
- 다른 학습자의 성적은 조회 불가

### BR-002: 총점 계산 공식
```
코스 총점 = Σ (과제 점수 × 비중 / 100)
단, status='graded'인 과제만 포함
```

### BR-003: 과제별 상태 표시
- **미제출**: submissions 레코드 없음
- **제출됨**: status='submitted', 채점 대기 중
- **지각 제출**: status='submitted', is_late=true
- **채점 완료**: status='graded', 점수 및 피드백 표시
- **재제출 요청**: status='resubmission_required', 피드백 강조

### BR-004: 지각 제출 표시
- is_late=true인 제출물은 별도 아이콘 표시
- 지각 제출도 채점되면 정상 점수로 반영
- 지각 페널티는 강사의 채점 재량

### BR-005: 피드백 표시
- status='graded' 또는 'resubmission_required'인 경우 피드백 표시
- 피드백이 긴 경우 "더보기" 버튼으로 펼침/접기

### BR-006: 정렬 및 필터
- 기본 정렬: 코스별 → 과제 마감일 순
- 필터: 채점 완료만 보기, 재제출 요청만 보기

### BR-007: 성적 통계
- 코스별 평균 점수 표시 (선택)
- 과제별 최고/최저 점수 표시 (선택)
- 학습 진행률 표시 (제출한 과제 수 / 전체 과제 수)

## Sequence Diagram

```plantuml
@startuml
actor Learner
participant FE
participant BE
database Database

Learner -> FE: 성적 페이지 접근
FE -> BE: GET /api/my-grades

BE -> Database: SELECT courses JOIN enrollments\nWHERE enrollments.user_id={user_id}
Database --> BE: 수강 중인 코스 목록

loop 각 코스
    BE -> Database: SELECT assignments\nWHERE course_id={course_id} AND status IN ('published', 'closed')
    Database --> BE: 과제 목록

    BE -> Database: SELECT submissions\nWHERE user_id={user_id}\nAND assignment_id IN (과제 ID 목록)
    Database --> BE: 제출물 및 채점 정보

    BE -> BE: 과제와 제출물 데이터 결합

    BE -> BE: 코스 총점 계산\n= SUM(score × weight / 100)\nWHERE status='graded'
end

BE --> FE: 200 OK\n{courses: [{course, assignments: [{assignment, submission, status}], totalScore}]}

FE -> Learner: 성적 페이지 표시

loop 각 코스
    FE -> Learner: 코스명 및 총점 표시
    loop 각 과제
        alt 미제출
            FE -> Learner: "미제출" 상태, 점수 "-"
        else 제출됨 (채점 대기)
            FE -> Learner: "채점 대기 중" 상태
            alt is_late = true
                FE -> Learner: 지각 제출 아이콘 표시
            end
        else 채점 완료
            FE -> Learner: 점수 및 피드백 표시
            alt is_late = true
                FE -> Learner: 지각 제출 아이콘 표시
            end
        else 재제출 요청
            FE -> Learner: "재제출 요청" 상태, 피드백 강조
            FE -> Learner: "재제출하기" 버튼 활성화
        end
    end
end

opt 과제 상세 보기
    Learner -> FE: 특정 과제 클릭
    FE -> Learner: 과제 상세 페이지로 이동\n(제출 내용, 전체 피드백 표시)
end

opt 재제출하기
    Learner -> FE: "재제출하기" 버튼 클릭
    FE -> Learner: 과제 제출 페이지로 이동\n(UC-004 진입)
end
@enduml
```
