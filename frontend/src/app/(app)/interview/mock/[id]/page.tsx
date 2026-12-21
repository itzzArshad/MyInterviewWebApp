import type { Metadata } from "next";
import { MockRunner } from "@/components/interview/MockRunner";

export const metadata: Metadata = { title: "Mock interview" };

export default async function MockPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <MockRunner id={Number(id)} />
    </div>
  );
}
