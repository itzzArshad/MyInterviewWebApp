import { Mark } from "@/components/book/Mark";

/** The app icon, drawn for next/og ImageResponse (inline styles only). */
export function AppMark({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, display: "flex", background: "#15171a" }}>
      <Mark size={size} />
    </div>
  );
}
