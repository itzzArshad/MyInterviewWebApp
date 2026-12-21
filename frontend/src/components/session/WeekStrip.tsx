import clsx from "clsx";
import { Check } from "lucide-react";
import type { TodayView } from "@/lib/types";

/** The last seven days, today on the right. */
export function WeekStrip({ week }: { week: TodayView["week"] }) {
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="Last seven days">
      {week.map((d, i) => {
        const date = new Date(d.date + "T00:00");
        const isToday = i === week.length - 1;
        return (
          <li key={d.date} className="flex flex-col items-center gap-1.5">
            <span
              className={clsx(
                "flex size-9 items-center justify-center rounded-full text-sm font-medium",
                d.completed ? "bg-streak text-streak-fg" : isToday ? "border-2 border-dashed border-streak text-fg" : "bg-bg-hover text-fg-muted",
              )}
            >
              {d.completed ? <Check className="size-4" strokeWidth={3} /> : date.getDate()}
            </span>
            <span className={clsx("text-xs", isToday ? "font-semibold text-fg" : "text-fg-muted")}>
              {isToday ? "Today" : date.toLocaleDateString(undefined, { weekday: "short" })}
            </span>
            <span className="sr-only">{d.completed ? "trained" : "not trained"}</span>
          </li>
        );
      })}
    </ol>
  );
}
