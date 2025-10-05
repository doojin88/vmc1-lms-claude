import "server-only";

import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";
import type { CurrentUserSnapshot, UserRole } from "../types";

const mapUser = async (user: User, supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) => {
  // profiles 테이블에서 role 정보 조회
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: UserRole }>();

  return {
    id: user.id,
    email: user.email,
    role: profile?.role,
    appMetadata: user.app_metadata ?? {},
    userMetadata: user.user_metadata ?? {},
  };
};

export const loadCurrentUser = async (): Promise<CurrentUserSnapshot> => {
  const supabase = await createSupabaseServerClient();
  const result = await supabase.auth.getUser();
  const user = result.data.user;

  if (user) {
    return {
      status: "authenticated",
      user: await mapUser(user, supabase),
    };
  }

  return { status: "unauthenticated", user: null };
};
