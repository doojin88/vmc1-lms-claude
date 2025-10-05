"use client";

import Image from "next/image";
import Link from "next/link";
import { useCurrentUser } from "@/features/auth/hooks/useCurrentUser";

type DashboardPageProps = {
  params: Promise<Record<string, never>>;
};

export default function InstructorDashboardPage({ params }: DashboardPageProps) {
  void params;
  const { user } = useCurrentUser();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">강사 대시보드</h1>
        <p className="text-slate-500">
          {user?.email ?? "알 수 없는 사용자"} 님, 환영합니다.
        </p>
      </header>
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <Image
          alt="강사 대시보드"
          src="https://picsum.photos/seed/instructor-dashboard/960/420"
          width={960}
          height={420}
          className="h-auto w-full object-cover"
        />
      </div>
      <section className="grid gap-4 md:grid-cols-2">
        <Link href="/instructor/courses">
          <article className="rounded-lg border border-slate-200 p-4 transition hover:border-slate-300 hover:shadow-md cursor-pointer">
            <h2 className="text-lg font-medium">내 코스 관리</h2>
            <p className="mt-2 text-sm text-slate-500">
              개설한 코스 목록과 수강생 현황을 확인할 수 있습니다.
            </p>
          </article>
        </Link>
        <article className="rounded-lg border border-slate-200 p-4">
          <h2 className="text-lg font-medium">과제 평가</h2>
          <p className="mt-2 text-sm text-slate-500">
            제출된 과제를 평가하고 피드백을 제공할 수 있습니다.
          </p>
        </article>
        <article className="rounded-lg border border-slate-200 p-4">
          <h2 className="text-lg font-medium">출석 관리</h2>
          <p className="mt-2 text-sm text-slate-500">
            학습자의 출석 현황을 확인하고 관리할 수 있습니다.
          </p>
        </article>
        <article className="rounded-lg border border-slate-200 p-4">
          <h2 className="text-lg font-medium">통계 분석</h2>
          <p className="mt-2 text-sm text-slate-500">
            코스별 학습 통계와 학습자 성과를 분석할 수 있습니다.
          </p>
        </article>
      </section>
    </div>
  );
}
