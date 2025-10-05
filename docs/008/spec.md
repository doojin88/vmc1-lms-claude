# UC-008: 코스 생성 & 관리

## Primary Actor
Instructor (강사)

## Precondition
- 사용자가 Instructor 역할로 로그인된 상태
- 강사 계정이 활성화되어 있음

## Trigger
강사가 대시보드에서 "코스 생성" 버튼 클릭

## Main Scenario

### 코스 생성
1. 강사가 대시보드에서 "코스 생성" 버튼 클릭
2. FE가 코스 생성 폼 표시
3. 강사가 코스 정보 입력
   - 제목 (필수)
   - 설명 (필수)
   - 카테고리 (필수)
   - 난이도 (필수)
   - 커리큘럼 (선택)
   - 강사 소개 (선택)
4. 강사가 "임시저장" 또는 "게시하기" 선택
5. FE가 입력값 검증 및 BE로 전송
6. BE가 강사 권한 검증
7. BE가 courses 테이블에 레코드 생성
   - "임시저장": status='draft'
   - "게시하기": status='published'
8. BE가 생성 성공 응답 반환
9. FE가 "내 코스" 목록으로 리다이렉트

### 코스 수정
10. 강사가 "내 코스" 목록에서 특정 코스 선택
11. 강사가 수정 버튼 클릭
12. FE가 코스 수정 폼 표시 (기존 데이터 로드)
13. 강사가 정보 수정
14. BE가 강사 소유권 검증
15. BE가 코스 정보 업데이트
16. FE가 수정 성공 메시지 표시

### 코스 상태 변경
17. 강사가 draft 코스를 "게시하기" 클릭
18. BE가 status='published'로 전환
19. 코스 카탈로그에 노출
20. 강사가 published 코스를 "보관하기" 클릭
21. BE가 status='archived'로 전환
22. 수강신청 불가, 기존 수강생만 접근

## Edge Cases

### E1: 필수 입력값 누락
- **발생**: 제목, 설명, 카테고리, 난이도 미입력
- **처리**: "필수 항목을 입력해주세요" 검증 오류

### E2: 타인 코스 수정 시도
- **발생**: 다른 강사의 코스 수정 시도
- **처리**: "권한이 없습니다" 403 Forbidden 오류

### E3: 게시된 코스 삭제 시도
- **발생**: published 또는 archived 상태 코스 삭제
- **처리**: "게시되거나 보관된 코스는 삭제할 수 없습니다" 400 오류

### E4: 중복 제목
- **발생**: 동일한 강사가 같은 제목의 코스 생성
- **처리**: 허용 (강사별로 중복 제목 관리 가능)

### E5: 네트워크 오류
- **발생**: 코스 생성/수정 중 네트워크 장애
- **처리**: "일시적인 오류가 발생했습니다. 다시 시도해주세요" 메시지

## Business Rules

### BR-001: 코스 상태 전이
- draft → published: 게시하기 클릭 시
- published → archived: 보관하기 클릭 시
- draft → deleted: 임시저장 상태에서만 삭제 가능
- 역방향 전이 불가 (archived → published 불가)

### BR-002: 필수 입력값
- 제목, 설명, 카테고리, 난이도는 필수
- 커리큘럼, 강사 소개는 선택 (권장)

### BR-003: 강사 소유권
- 코스 생성 시 instructor_id 자동 설정
- 본인이 생성한 코스만 수정/삭제 가능
- 다른 강사의 코스는 조회만 가능

### BR-004: 게시 후 제한
- published/archived 상태에서는 삭제 불가
- 제목, 카테고리, 난이도는 수정 가능
- 수강생이 있는 코스는 신중하게 수정

### BR-005: 수강신청 제어
- draft: 강사만 조회 가능
- published: 코스 카탈로그 노출, 수강신청 가능
- archived: 수강신청 불가, 기존 수강생만 접근

### BR-006: 평점 관리
- 코스 평점은 수강생 리뷰 기반 자동 계산
- average_rating, total_ratings 필드 자동 업데이트
- 평점은 강사가 직접 수정 불가

## Sequence Diagram

```plantuml
@startuml
actor Instructor
participant FE
participant BE
database Database

Instructor -> FE: 대시보드에서 "코스 생성" 클릭
FE -> Instructor: 코스 생성 폼 표시

Instructor -> FE: 제목, 설명, 카테고리, 난이도 입력
Instructor -> FE: 커리큘럼, 강사 소개 입력 (선택)
Instructor -> FE: "임시저장" 또는 "게시하기" 선택

FE -> FE: 입력값 검증\n(필수값, 카테고리/난이도 유효성)

alt 입력값 검증 실패
    FE -> Instructor: 검증 오류 메시지 표시
else 입력값 검증 성공
    alt "임시저장" 선택
        FE -> BE: POST /api/courses\n{title, description, category, difficulty, curriculum, status='draft'}
    else "게시하기" 선택
        FE -> BE: POST /api/courses\n{title, description, category, difficulty, curriculum, status='published'}
    end

    BE -> Database: SELECT id FROM profiles\nWHERE id={instructor_id} AND role='instructor'
    Database --> BE: 강사 권한 확인

    alt 권한 없음
        BE --> FE: 403 Forbidden
        FE -> Instructor: "권한이 없습니다" 메시지
    else 권한 있음
        BE -> Database: INSERT INTO courses\n(instructor_id, title, description,\ncategory, difficulty, curriculum, status)
        Database --> BE: 코스 생성 완료

        BE --> FE: 201 Created {course}
        FE -> Instructor: "내 코스" 목록으로 리다이렉트

        opt status = 'published'
            FE -> Instructor: "코스가 게시되었습니다" 메시지
            Database -> Database: 코스 카탈로그에 노출
        end
    end
end

alt 코스 수정
    Instructor -> FE: "내 코스" 목록에서 코스 선택
    FE -> BE: GET /api/courses/{course_id}
    BE -> Database: SELECT * FROM courses\nWHERE id={course_id}
    Database --> BE: 코스 정보
    BE --> FE: 200 OK {course}
    FE -> Instructor: 코스 수정 폼 표시

    Instructor -> FE: 정보 수정 후 "저장" 클릭
    FE -> BE: PUT /api/courses/{course_id}\n{updated fields}

    BE -> Database: SELECT instructor_id FROM courses\nWHERE id={course_id}
    Database --> BE: 강사 소유권 확인

    alt 소유권 있음
        BE -> Database: UPDATE courses\nSET title=?, description=?, ...\nWHERE id={course_id}
        Database --> BE: 수정 완료
        BE --> FE: 200 OK {course}
        FE -> Instructor: "수정되었습니다" 메시지
    else 소유권 없음
        BE --> FE: 403 Forbidden
        FE -> Instructor: "권한이 없습니다" 메시지
    end
end

alt 코스 상태 변경
    Instructor -> FE: draft 코스에서 "게시하기" 클릭
    FE -> BE: PUT /api/courses/{course_id}/publish
    BE -> Database: UPDATE courses\nSET status='published'\nWHERE id={course_id}
    Database --> BE: 상태 변경 완료
    BE --> FE: 200 OK
    FE -> Instructor: "코스가 게시되었습니다" 메시지

    Instructor -> FE: published 코스에서 "보관하기" 클릭
    FE -> BE: PUT /api/courses/{course_id}/archive
    BE -> Database: UPDATE courses\nSET status='archived'\nWHERE id={course_id}
    Database --> BE: 상태 변경 완료
    BE --> FE: 200 OK
    FE -> Instructor: "코스가 보관되었습니다" 메시지
end
@enduml
```
