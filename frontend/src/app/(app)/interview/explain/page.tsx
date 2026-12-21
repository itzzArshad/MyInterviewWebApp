import type { Metadata } from "next";
import { Suspense } from "react";
import { ExplainPractice } from "@/components/interview/ExplainPractice";

export const metadata: Metadata = { title: "Explain practice" };

export default function ExplainPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <Suspense>
        <ExplainPractice />
      </Suspense>
    </div>
  );
}
