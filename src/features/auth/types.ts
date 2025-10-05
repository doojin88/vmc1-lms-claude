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

export type CurrentUser = {
  id: string;
  email: string | null;
  role?: UserRole;
  appMetadata: Record<string, unknown>;
  userMetadata: Record<string, unknown>;
};

export type CurrentUserSnapshot =
  | { status: "authenticated"; user: CurrentUser }
  | { status: "unauthenticated"; user: null }
  | { status: "loading"; user: CurrentUser | null };

export type CurrentUserContextValue = CurrentUserSnapshot & {
  refresh: () => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
};
