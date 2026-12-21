import type { NextRequest } from "next/server";

/**
 * A daily calendar event with an alert, as an .ics file. It uses the phone's own calendar, so it needs no
 * notification service. Times are "floating" (no timezone): 19:30 means 19:30 wherever you are.
 */
export function GET(req: NextRequest) {
  const time = req.nextUrl.searchParams.get("time") ?? "";
  const date = req.nextUrl.searchParams.get("date") ?? "";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date)) {
    return new Response("Expected time=HH:MM and date=YYYY-MM-DD", { status: 400 });
  }
  const url = `${req.nextUrl.origin}/train?len=5`;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Backend Academy//Daily training//EN",
    "BEGIN:VEVENT",
    `UID:daily-training-${stamp}@backend-academy`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${date.replace(/-/g, "")}T${time.replace(":", "")}00`,
    "DURATION:PT15M",
    "RRULE:FREQ=DAILY",
    "SUMMARY:Java training: just 5 minutes",
    `DESCRIPTION:Open and press start: ${url}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Java training: just 5 minutes",
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="daily-training.ics"' },
  });
}
