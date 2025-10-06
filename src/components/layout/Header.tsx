"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { useCurrentUser } from "@/features/auth/hooks/useCurrentUser";

export function Header() {
  const { user, isAuthenticated, isLoading, refresh } = useCurrentUser();
  const router = useRouter();

  const handleSignOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    await refresh();
    router.replace("/");
  }, [refresh, router]);

  const navigation = useMemo(() => {
    // 비로그인 상태: 강의 목록만 표시
    if (!isAuthenticated || !user) {
      return (
        <nav className="flex items-center gap-4">
          <Link
            href="/courses"
            className="text-sm text-slate-300 transition hover:text-white"
          >
            강의 목록
          </Link>
        </nav>
      );
    }

    // 강사: 강사 대시보드 + 강의 목록
    if (user.role === 'instructor') {
      return (
        <nav className="flex items-center gap-4">
          <Link
            href="/instructor/dashboard"
            className="text-sm text-slate-300 transition hover:text-white"
          >
            강사 대시보드
          </Link>
          <Link
            href="/courses"
            className="text-sm text-slate-300 transition hover:text-white"
          >
            강의 목록
          </Link>
        </nav>
      );
    }

    // 학습자: 학습자 대시보드 + 강의 목록
    return (
      <nav className="flex items-center gap-4">
        <Link
          href="/learner/dashboard"
          className="text-sm text-slate-300 transition hover:text-white"
        >
          학습자 대시보드
        </Link>
        <Link
          href="/courses"
          className="text-sm text-slate-300 transition hover:text-white"
        >
          강의 목록
        </Link>
      </nav>
    );
  }, [isAuthenticated, user]);

  const authActions = useMemo(() => {
    if (isLoading) {
      return (
        <span className="text-sm text-slate-300">세션 확인 중...</span>
      );
    }

    if (isAuthenticated && user) {
      return (
        <div className="flex items-center gap-3 text-sm text-slate-200">
          <span className="truncate">{user.email ?? "알 수 없는 사용자"}</span>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1 rounded-md bg-slate-100 px-3 py-1 text-slate-900 transition hover:bg-white"
          >
            <LogOut className="h-4 w-4" />
            로그아웃
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-3 text-sm">
        <Link
          href="/login"
          className="rounded-md border border-slate-600 px-3 py-1 text-slate-200 transition hover:border-slate-400 hover:bg-slate-800"
        >
          로그인
        </Link>
        <Link
          href="/signup"
          className="rounded-md bg-slate-100 px-3 py-1 text-slate-900 transition hover:bg-white"
        >
          회원가입
        </Link>
      </div>
    );
  }, [handleSignOut, isAuthenticated, isLoading, user]);

  return (
    <header className="border-b border-slate-700 bg-slate-900/80">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-sm font-medium text-slate-300 hover:text-white transition">
            LEO 학습 관리 시스템
          </Link>
          {navigation}
        </div>
        {authActions}
      </div>
    </header>
  );
}
