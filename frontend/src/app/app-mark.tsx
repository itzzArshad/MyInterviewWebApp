import { Mark } from "@/components/brand/Mark";

/** The app icon, drawn for next/og ImageResponse (inline styles only). */
export function AppMark({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, display: "flex", background: "#f9b280" }}>
      <Mark size={size} fill="#f9b280" ink="#1f0f09" />
    </div>
  );
}
