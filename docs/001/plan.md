# UC-001: 역할 선택 & 온보딩 - Implementation Plan

## 개요

### Backend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Auth Route | `src/features/auth/backend/route.ts` | 회원가입 API 엔드포인트 |
| Auth Service | `src/features/auth/backend/service.ts` | Supabase Auth 및 프로필 생성 로직 |
| Auth Schema | `src/features/auth/backend/schema.ts` | 회원가입 요청/응답 스키마 |
| Auth Error | `src/features/auth/backend/error.ts` | 인증 관련 에러 코드 정의 |

### Frontend Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Signup Page | `src/app/signup/page.tsx` | 회원가입 페이지 (이미 존재) |
| Signup Form | `src/features/auth/components/signup-form.tsx` | 회원가입 폼 컴포넌트 |
| Role Selector | `src/features/auth/components/role-selector.tsx` | 역할 선택 컴포넌트 |
| Terms Checkbox | `src/features/auth/components/terms-checkbox.tsx` | 약관 동의 체크박스 |
| useSignup Hook | `src/features/auth/hooks/useSignup.ts` | 회원가입 mutation hook |

### Shared Modules
| 모듈 | 위치 | 설명 |
|------|------|------|
| Auth Types | `src/features/auth/types.ts` | 역할(Role) 타입 정의 (이미 존재) |
| Auth Constants | `src/features/auth/constants.ts` | 역할 목록, 비밀번호 정책 상수 |
| Phone Validator | `src/lib/validators/phone.ts` | 휴대폰번호 유효성 검증 |
| Password Validator | `src/lib/validators/password.ts` | 비밀번호 유효성 검증 |

## Diagram

```mermaid
graph TB
    subgraph Frontend
        SP[Signup Page]
        SF[Signup Form]
        RS[Role Selector]
        TC[Terms Checkbox]
        UH[useSignup Hook]

        SP --> SF
        SF --> RS
        SF --> TC
        SF --> UH
    end

    subgraph Backend
        AR[Auth Route]
        AS[Auth Service]
        ASC[Auth Schema]
        AE[Auth Error]

        AR --> AS
        AR --> ASC
        AS --> AE
    end

    subgraph Shared
        AT[Auth Types]
        AC[Auth Constants]
        PV[Phone Validator]
        PWV[Password Validator]
    end

    subgraph Database
        AUTH[Supabase Auth]
        PROF[profiles]
        TERMS[terms_agreements]
    end

    UH -->|POST /api/auth/signup| AR
    AS --> AUTH
    AS --> PROF
    AS --> TERMS
    SF --> PV
    SF --> PWV
    RS --> AT
    SF --> AC
```

## Implementation Plan

### 1. Shared Modules

#### 1.1 Auth Types (`src/features/auth/types.ts`)
**기능**: 역할(Role) 타입 정의
```typescript
export type UserRole = 'learner' | 'instructor';

export interface SignupRequest {
  email: string;
  password: string;
  role: UserRole;
  name: string;
  phone: string;
  termsAgreed: boolean;
}

export interface SignupResponse {
  token: string;
  role: UserRole;
  userId: string;
}
```

#### 1.2 Auth Constants (`src/features/auth/constants.ts`)
**기능**: 역할 목록, 비밀번호 정책 상수
```typescript
export const USER_ROLES: UserRole[] = ['learner', 'instructor'];

export const PASSWORD_POLICY = {
  minLength: 8,
  requiresNumber: true,
  requiresLetter: true,
};

export const REDIRECT_PATHS = {
  learner: '/courses',
  instructor: '/dashboard',
};
```

#### 1.3 Phone Validator (`src/lib/validators/phone.ts`)
**기능**: 휴대폰번호 검증 (010-XXXX-XXXX 형식)
```typescript
export const validatePhone = (phone: string): boolean => {
  const phoneRegex = /^010-\d{4}-\d{4}$/;
  return phoneRegex.test(phone);
};

export const phoneSchema = z.string().refine(validatePhone, {
  message: '휴대폰번호는 010-XXXX-XXXX 형식이어야 합니다',
});
```

**Unit Test**:
```typescript
describe('validatePhone', () => {
  it('should accept valid phone format', () => {
    expect(validatePhone('010-1234-5678')).toBe(true);
  });

  it('should reject invalid format', () => {
    expect(validatePhone('010-12345')).toBe(false);
    expect(validatePhone('01012345678')).toBe(false);
  });
});
```

#### 1.4 Password Validator (`src/lib/validators/password.ts`)
**기능**: 비밀번호 정책 검증
```typescript
export const validatePassword = (password: string): boolean => {
  const hasMinLength = password.length >= 8;
  const hasNumber = /\d/.test(password);
  const hasLetter = /[a-zA-Z]/.test(password);

  return hasMinLength && hasNumber && hasLetter;
};

export const passwordSchema = z.string()
  .min(8, '비밀번호는 최소 8자 이상이어야 합니다')
  .refine(validatePassword, {
    message: '비밀번호는 영문과 숫자를 포함해야 합니다',
  });
```

**Unit Test**:
```typescript
describe('validatePassword', () => {
  it('should accept valid password', () => {
    expect(validatePassword('abcd1234')).toBe(true);
  });

  it('should reject too short password', () => {
    expect(validatePassword('abc123')).toBe(false);
  });

  it('should reject password without number', () => {
    expect(validatePassword('abcdefgh')).toBe(false);
  });
});
```

---

### 2. Backend Modules

#### 2.1 Auth Schema (`src/features/auth/backend/schema.ts`)
**기능**: Zod 스키마 정의
```typescript
export const SignupRequestSchema = z.object({
  email: z.string().email(),
  password: passwordSchema,
  role: z.enum(['learner', 'instructor']),
  name: z.string().min(1),
  phone: phoneSchema,
  termsAgreed: z.boolean().refine(val => val === true, {
    message: '약관에 동의해주세요',
  }),
});

export const SignupResponseSchema = z.object({
  token: z.string(),
  role: z.enum(['learner', 'instructor']),
  userId: z.string().uuid(),
});

export type SignupRequest = z.infer<typeof SignupRequestSchema>;
export type SignupResponse = z.infer<typeof SignupResponseSchema>;
```

#### 2.2 Auth Error (`src/features/auth/backend/error.ts`)
**기능**: 에러 코드 정의
```typescript
export const authErrorCodes = {
  emailExists: 'EMAIL_EXISTS',
  weakPassword: 'WEAK_PASSWORD',
  authFailed: 'AUTH_FAILED',
  profileCreationFailed: 'PROFILE_CREATION_FAILED',
  termsAgreementFailed: 'TERMS_AGREEMENT_FAILED',
  validationError: 'VALIDATION_ERROR',
} as const;

export type AuthServiceError = typeof authErrorCodes[keyof typeof authErrorCodes];
```

#### 2.3 Auth Service (`src/features/auth/backend/service.ts`)
**기능**: 회원가입 비즈니스 로직
```typescript
export const createUser = async (
  client: SupabaseClient,
  request: SignupRequest
): Promise<HandlerResult<SignupResponse, AuthServiceError, unknown>> => {
  // 1. Supabase Auth 계정 생성
  const { data: authData, error: authError } = await client.auth.signUp({
    email: request.email,
    password: request.password,
  });

  if (authError) {
    if (authError.message.includes('already registered')) {
      return failure(409, authErrorCodes.emailExists, '이미 사용 중인 이메일입니다');
    }
    return failure(500, authErrorCodes.authFailed, authError.message);
  }

  const userId = authData.user!.id;

  // 2. profiles 테이블 생성
  const { error: profileError } = await client
    .from('profiles')
    .insert({
      id: userId,
      role: request.role,
      name: request.name,
      phone: request.phone,
    });

  if (profileError) {
    return failure(500, authErrorCodes.profileCreationFailed, profileError.message);
  }

  // 3. terms_agreements 테이블 생성
  const { error: termsError } = await client
    .from('terms_agreements')
    .insert({
      user_id: userId,
      agreed_at: new Date().toISOString(),
    });

  if (termsError) {
    return failure(500, authErrorCodes.termsAgreementFailed, termsError.message);
  }

  // 4. JWT 토큰 발급
  const token = authData.session!.access_token;

  return success({
    token,
    role: request.role,
    userId,
  });
};
```

**Unit Test**:
```typescript
describe('createUser', () => {
  it('should create user successfully', async () => {
    const result = await createUser(mockClient, validRequest);
    expect(result.ok).toBe(true);
    expect(result.data.role).toBe('learner');
  });

  it('should reject duplicate email', async () => {
    const result = await createUser(mockClient, duplicateRequest);
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(authErrorCodes.emailExists);
  });
});
```

#### 2.4 Auth Route (`src/features/auth/backend/route.ts`)
**기능**: POST /api/auth/signup 엔드포인트
```typescript
export const registerAuthRoutes = (app: Hono<AppEnv>) => {
  app.post('/auth/signup', async (c) => {
    const body = await c.req.json();
    const parsed = SignupRequestSchema.safeParse(body);

    if (!parsed.success) {
      return respond(
        c,
        failure(400, 'INVALID_SIGNUP_REQUEST', 'Invalid request data', parsed.error.format())
      );
    }

    const supabase = getSupabase(c);
    const result = await createUser(supabase, parsed.data);

    return respond(c, result);
  });
};
```

---

### 3. Frontend Modules

#### 3.1 Role Selector (`src/features/auth/components/role-selector.tsx`)
**기능**: 역할 선택 라디오 버튼
```typescript
interface RoleSelectorProps {
  value: UserRole | null;
  onChange: (role: UserRole) => void;
}

export const RoleSelector = ({ value, onChange }: RoleSelectorProps) => {
  return (
    <div>
      <Label>역할 선택</Label>
      <div className="flex gap-4">
        <label>
          <input type="radio" name="role" value="learner"
                 checked={value === 'learner'}
                 onChange={() => onChange('learner')} />
          학습자
        </label>
        <label>
          <input type="radio" name="role" value="instructor"
                 checked={value === 'instructor'}
                 onChange={() => onChange('instructor')} />
          강사
        </label>
      </div>
    </div>
  );
};
```

**QA Sheet**:
- [ ] 역할 선택 시 선택 상태가 UI에 반영되는가?
- [ ] 초기 값이 null일 때 아무것도 선택되지 않은 상태인가?
- [ ] 라디오 버튼 클릭 시 onChange가 호출되는가?

#### 3.2 Terms Checkbox (`src/features/auth/components/terms-checkbox.tsx`)
**기능**: 약관 동의 체크박스
```typescript
interface TermsCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}

export const TermsCheckbox = ({ checked, onChange, error }: TermsCheckboxProps) => {
  return (
    <div>
      <label className="flex items-center gap-2">
        <Checkbox checked={checked} onCheckedChange={onChange} />
        <span>서비스 이용약관 및 개인정보 처리방침에 동의합니다</span>
      </label>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
};
```

**QA Sheet**:
- [ ] 체크박스 클릭 시 checked 상태가 토글되는가?
- [ ] error prop이 전달되면 에러 메시지가 표시되는가?
- [ ] 체크박스가 시각적으로 접근성을 준수하는가?

#### 3.3 useSignup Hook (`src/features/auth/hooks/useSignup.ts`)
**기능**: 회원가입 mutation
```typescript
export const useSignup = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: SignupRequest) => {
      const { data: response } = await apiClient.post('/api/auth/signup', data);
      return SignupResponseSchema.parse(response);
    },
    onSuccess: (data) => {
      localStorage.setItem('token', data.token);
      router.push(REDIRECT_PATHS[data.role]);
    },
    onError: (error) => {
      const message = extractApiErrorMessage(error, '회원가입에 실패했습니다');
      throw new Error(message);
    },
  });
};
```

#### 3.4 Signup Form (`src/features/auth/components/signup-form.tsx`)
**기능**: 회원가입 폼 전체 통합
```typescript
export const SignupForm = () => {
  const form = useForm<SignupRequest>({
    resolver: zodResolver(SignupRequestSchema),
  });

  const signup = useSignup();

  const onSubmit = (data: SignupRequest) => {
    signup.mutate(data);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Input {...form.register('email')} type="email" placeholder="이메일" />
      <Input {...form.register('password')} type="password" placeholder="비밀번호" />
      <Input {...form.register('name')} placeholder="이름" />
      <Input {...form.register('phone')} placeholder="010-XXXX-XXXX" />

      <RoleSelector
        value={form.watch('role')}
        onChange={(role) => form.setValue('role', role)}
      />

      <TermsCheckbox
        checked={form.watch('termsAgreed')}
        onChange={(checked) => form.setValue('termsAgreed', checked)}
        error={form.formState.errors.termsAgreed?.message}
      />

      <Button type="submit" loading={signup.isPending}>가입하기</Button>
    </form>
  );
};
```

**QA Sheet**:
- [ ] 모든 필드가 정상적으로 입력되는가?
- [ ] 유효성 검증 에러가 각 필드 아래에 표시되는가?
- [ ] 제출 버튼 클릭 시 로딩 상태가 표시되는가?
- [ ] 회원가입 성공 시 역할에 따라 올바른 페이지로 리다이렉트되는가?
- [ ] 이메일 중복 에러가 사용자에게 명확히 표시되는가?
- [ ] 약관 미동의 시 제출이 차단되고 에러가 표시되는가?
