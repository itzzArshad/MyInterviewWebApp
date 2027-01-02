import type { Metadata } from "next";
import { serverApi } from "@/lib/server-api";
import type { PathNode } from "@/lib/types";
import { SubjectTopics } from "@/components/learn/SubjectTopics";

export const metadata: Metadata = { title: "Learn" };

export default async function LearnPage() {
  const subjects = (await serverApi<PathNode[]>("/learn/tree")).flatMap((p) => p.subjects);
  return (
    <div className="mx-auto max-w-3xl px-4 py-5 md:px-6 md:py-14">
      <h1 className="title">Learn</h1>
      <SubjectTopics subjects={subjects} />
    </div>
  );
}
