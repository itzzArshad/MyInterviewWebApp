import type { TodayView } from "./types";

export type SessionLength = 5 | 15 | 30;
export const LENGTHS: SessionLength[] = [5, 15, 30];

export interface SessionPlan {
  cards: number;
  parts: number;
  drill: boolean;
  explain: boolean;
}

const SIZE: Record<SessionLength, { cards: number; parts: number }> = {
  5: { cards: 5, parts: 1 },
  15: { cards: 10, parts: 2 },
  30: { cards: 20, parts: 4 },
};

export const parseLength = (v: string | undefined): SessionLength => (v === "15" ? 15 : v === "30" ? 30 : 5);

/** What a session of this length contains today. The drill and the spoken answer are once a day. */
export function planSession(today: TodayView, len: SessionLength): SessionPlan {
  const done = (k: string) => today.steps.some((s) => s.key === k && s.done);
  const plan = {
    cards: Math.min(today.revision.dueNow, SIZE[len].cards),
    parts: today.learn ? SIZE[len].parts : 0,
    drill: len > 5 && !!today.drill && !done("think"),
    explain: len > 5 && !!today.explainKey && !done("explain"),
  };
  // Nothing due and nothing to read: a short session still has something to do.
  if (plan.cards + plan.parts === 0 && !plan.drill && !plan.explain) {
    plan.drill = !!today.drill && !done("think");
    plan.explain = !plan.drill && !!today.explainKey;
  }
  return plan;
}

export const isEmptyPlan = (p: SessionPlan) => p.cards + p.parts === 0 && !p.drill && !p.explain;

export const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365];
export const nextMilestone = (streak: number) => MILESTONES.find((m) => m > streak) ?? streak + 100;

export const DEFAULT_GOAL = 5;

/** Days trained since Monday, and the days that can still count (today too, if it does not yet). */
export function trainedThisWeek({ week }: Pick<TodayView, "week">) {
  const today = week[week.length - 1];
  const weekday = (new Date(today.date + "T00:00").getDay() + 6) % 7; // Monday = 0
  const done = week.slice(-(weekday + 1)).filter((d) => d.completed).length;
  return { done, daysLeft: 6 - weekday + (today.completed ? 0 : 1) };
}
