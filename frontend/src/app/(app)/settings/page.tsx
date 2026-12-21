import type { Metadata } from "next";
import { serverApi } from "@/lib/server-api";
import type { GitHubStatus } from "@/lib/types";
import { ReminderCard } from "@/components/today/ReminderCard";
import { WeekPromise } from "@/components/today/WeekPromise";
import { GitHubSettings } from "./GitHubSettings";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const status = await serverApi<GitHubStatus>("/github/status");
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="title">Settings</h1>
      <WeekPromise />
      <div className="mt-3"><ReminderCard /></div>
      <GitHubSettings status={status} />
    </div>
  );
}
