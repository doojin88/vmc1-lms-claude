# UC-001: 역할 선택 & 온보딩

## Primary Actor
신규 사용자 (Learner 또는 Instructor)

## Precondition
- 사용자가 LMS 시스템에 접속 가능한 상태
- 유효한 이메일 주소를 보유

## Trigger
사용자가 회원가입 페이지에 접근하여 가입 프로세스를 시작

## Main Scenario

1. 사용자가 이메일과 비밀번호를 입력
2. 사용자가 역할(Learner/Instructor)을 선택
3. 사용자가 이름과 휴대폰번호를 입력
4. 사용자가 약관에 동의
5. FE가 입력 데이터를 검증하고 BE로 전송
6. BE가 Supabase Auth를 통해 계정 생성
7. BE가 profiles 테이블에 사용자 프로필 생성
8. BE가 terms_agreements 테이블에 약관 동의 이력 저장
9. BE가 JWT 토큰 발급
10. FE가 토큰을 저장하고 역할에 따라 리다이렉트
    - Learner → 코스 카탈로그 페이지
    - Instructor → 대시보드 페이지

## Edge Cases

### E1: 이메일 중복
- **발생**: 이미 등록된 이메일로 가입 시도
- **처리**: "이미 사용 중인 이메일입니다" 오류 메시지 표시

### E2: 비밀번호 정책 위반
- **발생**: 약한 비밀번호 입력 (최소 길이 미달 등)
- **처리**: 비밀번호 요구사항 안내 메시지 표시

### E3: 필수 입력값 누락
- **발생**: 이름, 휴대폰번호 미입력
- **처리**: 해당 필드에 필수 입력 오류 표시

### E4: 약관 미동의
- **발생**: 약관 체크박스 선택하지 않고 가입 시도
- **처리**: "약관에 동의해주세요" 오류 메시지 표시

### E5: 네트워크 오류
- **발생**: 가입 요청 중 네트워크 장애
- **처리**: "일시적인 오류가 발생했습니다. 다시 시도해주세요" 메시지 표시

## Business Rules

### BR-001: 역할 불변성
- 사용자는 가입 시 선택한 역할을 변경할 수 없음
- 역할 변경이 필요한 경우 별도 계정 생성 필요

### BR-002: 필수 프로필 정보
- 이름, 휴대폰번호는 필수 입력 항목
- 휴대폰번호는 국내 형식(010-XXXX-XXXX) 준수

### BR-003: 약관 동의 이력
- 약관 동의 시점이 terms_agreements 테이블에 기록됨
- 향후 약관 변경 시 추가 동의 이력 관리 가능

### BR-004: 비밀번호 정책
- 최소 8자 이상
- 영문, 숫자 조합 권장

### BR-005: 이메일 인증
- 현재 버전에서는 이메일 인증 단계 생략
- 향후 요구사항에 따라 추가 가능

## Sequence Diagram

```plantuml
@startuml
actor User
participant FE
participant BE
database Database

User -> FE: 회원가입 페이지 접근
FE -> User: 가입 폼 표시

User -> FE: 이메일, 비밀번호 입력
User -> FE: 역할 선택 (Learner/Instructor)
User -> FE: 이름, 휴대폰번호 입력
User -> FE: 약관 동의 체크
User -> FE: 가입 버튼 클릭

FE -> FE: 입력값 유효성 검증
FE -> BE: POST /api/auth/signup\n{email, password, role, name, phone}

BE -> BE: 입력 데이터 검증
BE -> Database: Supabase Auth 계정 생성
Database --> BE: user_id 반환

BE -> Database: INSERT profiles\n(id, role, name, phone)
Database --> BE: 프로필 생성 완료

BE -> Database: INSERT terms_agreements\n(user_id, agreed_at)
Database --> BE: 약관 동의 저장 완료

BE -> BE: JWT 토큰 생성
BE --> FE: 200 OK\n{token, role}

FE -> FE: 토큰 로컬 저장
alt role = learner
    FE -> User: 코스 카탈로그 페이지로 이동
else role = instructor
    FE -> User: 대시보드 페이지로 이동
end
@enduml
```
