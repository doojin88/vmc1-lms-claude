"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/features/auth/hooks/useCurrentUser";

type DashboardPageProps = {
  params: Promise<Record<string, never>>;
};

export default function LearnerDashboardPage({ params }: DashboardPageProps) {
  void params;
  const { user } = useCurrentUser();
  const router = useRouter();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">학습자 대시보드</h1>
        <p className="text-slate-500">
          {user?.email ?? "알 수 없는 사용자"} 님, 환영합니다.
        </p>
      </header>
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <Image
          alt="학습자 대시보드"
          src="https://picsum.photos/seed/learner-dashboard/960/420"
          width={960}
          height={420}
          className="h-auto w-full object-cover"
        />
      </div>
      <section className="grid gap-4 md:grid-cols-2">
        <article
          className="rounded-lg border border-slate-200 p-4 cursor-pointer hover:border-slate-300 hover:shadow-md transition-all"
          onClick={() => router.push('/my-courses')}
        >
          <h2 className="text-lg font-medium">내 학습 현황</h2>
          <p className="mt-2 text-sm text-slate-500">
            수강 중인 코스와 학습 진도를 확인할 수 있습니다.
          </p>
        </article>
        <article className="rounded-lg border border-slate-200 p-4">
          <h2 className="text-lg font-medium">과제 제출</h2>
          <p className="mt-2 text-sm text-slate-500">
            제출해야 할 과제 목록과 마감일을 확인할 수 있습니다.
          </p>
        </article>
        <article className="rounded-lg border border-slate-200 p-4">
          <h2 className="text-lg font-medium">학습 통계</h2>
          <p className="mt-2 text-sm text-slate-500">
            학습 시간, 완료한 강의 수 등 통계를 확인할 수 있습니다.
          </p>
        </article>
        <article className="rounded-lg border border-slate-200 p-4">
          <h2 className="text-lg font-medium">피드백</h2>
          <p className="mt-2 text-sm text-slate-500">
            강사로부터 받은 피드백과 성적을 확인할 수 있습니다.
          </p>
        </article>
      </section>
    </div>
  );
}
