import { Mark } from "@/components/brand/Mark";

/** The app icon, drawn for next/og ImageResponse (inline styles only). */
export function AppMark({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, display: "flex", background: "#2f6bea" }}>
      <Mark size={size} />
    </div>
  );
}
