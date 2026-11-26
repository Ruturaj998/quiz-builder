import { createFileRoute } from "@tanstack/react-router";
import { Layers3 } from "lucide-react";
import CustomQuiz from "./-module/Home/components/CustomQuiz";

export const Route = createFileRoute("/")({ component: HomePage });

export function HomePage() {
  return (
    <main className="my-auto w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-xl">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
        <h1 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Layers3 aria-hidden="true" className="text-indigo-600" size={22} /> Quiz Builder
        </h1>
      </header>
      <CustomQuiz />
    </main>
  );
}
