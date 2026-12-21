import clsx from "clsx";
import type { TodayView } from "@/lib/types";

const SHAPES = ["M0 0H20A20 20 0 0 1 0 20Z", "M0 0H20L0 20Z", "M0 0A20 20 0 0 1 20 20A20 20 0 0 1 0 0Z"];
const SUBJECTS = ["java", "system-design", "spring", "backend"];

/** The last seven days, today on the right. A day you trained becomes a tile. */
export function WeekStrip({ week }: { week: TodayView["week"] }) {
  return (
    <ol className="grid grid-cols-7 gap-1.5" aria-label="Last seven days">
      {week.map((d, i) => {
        const date = new Date(d.date + "T00:00");
        const isToday = i === week.length - 1;
        const n = date.getDate();
        return (
          <li key={d.date}>
            <div data-subject={SUBJECTS[n % 4]} className={clsx("flex aspect-square items-center justify-center overflow-hidden", d.completed ? "bg-book" : isToday ? "border-2 border-fg" : "bg-bg-hover")}>
              {d.completed ? (
                <svg viewBox="0 0 20 20" className="size-full" aria-hidden><path d={SHAPES[n % 3]} fill="var(--book-a)" transform={`rotate(${(n % 4) * 90} 10 10)`} /></svg>
              ) : (
                <span className={clsx("font-semibold tabular-nums", isToday ? "text-fg" : "text-fg-faint")}>{n}</span>
              )}
            </div>
            <span className={clsx("mt-1 block text-center text-xs", isToday ? "font-bold text-fg" : "text-fg-muted")}>
              {isToday ? "Today" : date.toLocaleDateString(undefined, { weekday: "short" })}
            </span>
            <span className="sr-only">{d.completed ? "trained" : "not trained"}</span>
          </li>
        );
      })}
    </ol>
  );
}
