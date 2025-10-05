"use client";

import Image from "next/image";
import { BookOpen, Users, Award, TrendingUp, Check } from "lucide-react";

const features = [
  {
    icon: <BookOpen className="w-6 h-6" />,
    title: "체계적인 학습 관리",
    description: "코스 개설부터 학습 진도 추적까지 모든 학습 과정을 한 곳에서 관리하세요.",
  },
  {
    icon: <Users className="w-6 h-6" />,
    title: "강사-학습자 소통",
    description: "실시간 피드백과 과제 평가로 효과적인 교육 커뮤니케이션을 경험하세요.",
  },
  {
    icon: <Award className="w-6 h-6" />,
    title: "성과 분석 & 평가",
    description: "학습 통계와 성과 분석으로 데이터 기반 교육 의사결정을 지원합니다.",
  },
  {
    icon: <TrendingUp className="w-6 h-6" />,
    title: "지속적인 성장",
    description: "출석 관리, 과제 제출, 학습 통계를 통해 지속적인 학습 성장을 도모하세요.",
  },
];

const benefits = [
  "강사와 학습자 모두를 위한 통합 플랫폼",
  "직관적인 인터페이스로 쉬운 학습 관리",
  "실시간 학습 현황 및 통계 확인",
  "체계적인 과제 제출 및 평가 시스템",
  "모바일 친화적인 반응형 디자인",
];

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white">
      {/* Hero Section */}
      <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-8 px-6 py-20 text-center">
        <h1 className="text-5xl font-bold tracking-tight md:text-6xl lg:text-7xl">
          LEO 학습 관리 시스템
        </h1>
        <p className="max-w-2xl text-lg text-slate-300 md:text-xl">
          강사와 학습자를 위한 통합 학습 관리 플랫폼
          <br />
          효율적인 교육 관리와 체계적인 학습 경험을 제공합니다
        </p>
      </section>

      {/* Hero Image */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-20">
        <div className="overflow-hidden rounded-2xl border border-slate-700 shadow-2xl">
          <Image
            alt="LEO 학습 관리 시스템 대시보드"
            src="https://picsum.photos/seed/lms-hero/1200/600"
            width={1200}
            height={600}
            className="h-auto w-full object-cover"
            priority
          />
        </div>
      </section>

      {/* Features Section */}
      <section className="mx-auto w-full max-w-6xl px-6 py-20">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold md:text-4xl">
            왜 LEO를 선택해야 할까요?
          </h2>
          <p className="mt-4 text-lg text-slate-300">
            교육 관리에 필요한 모든 기능을 하나로
          </p>
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          {features.map((feature, index) => (
            <div
              key={index}
              className="rounded-xl border border-slate-700 bg-slate-900/60 p-6 transition hover:border-slate-600 hover:bg-slate-900/80"
            >
              <div className="mb-4 inline-flex rounded-lg bg-blue-600/10 p-3 text-blue-400">
                {feature.icon}
              </div>
              <h3 className="mb-2 text-xl font-semibold">{feature.title}</h3>
              <p className="text-slate-300">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="mx-auto w-full max-w-6xl px-6 py-20">
        <div className="rounded-2xl border border-slate-700 bg-slate-900/60 p-8 md:p-12">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold md:text-4xl">
              LEO의 핵심 가치
            </h2>
            <p className="mt-4 text-lg text-slate-300">
              교육의 질을 높이고 학습 효율을 극대화합니다
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="mt-1 flex-shrink-0 rounded-full bg-blue-600/10 p-1">
                  <Check className="h-5 w-5 text-blue-400" />
                </div>
                <p className="text-lg text-slate-200">{benefit}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="mx-auto w-full max-w-6xl px-6 py-20">
        <div className="rounded-2xl border border-slate-700 bg-gradient-to-r from-blue-600/20 to-purple-600/20 p-12 text-center">
          <h2 className="text-3xl font-bold md:text-4xl">
            지금 바로 시작하세요
          </h2>
          <p className="mt-4 text-lg text-slate-300">
            LEO와 함께 더 나은 교육 경험을 만들어보세요
          </p>
        </div>
      </section>
    </main>
  );
}
