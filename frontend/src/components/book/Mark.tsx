/** The academy's mark: four cut-paper tiles, one colour per subject. */
export function Mark({ className, size }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} aria-hidden>
      <rect width="20" height="20" fill="#d4371a" />
      <path d="M0 20A20 20 0 0 1 20 0V20Z" fill="#ffd24a" />
      <rect x="20" width="20" height="20" fill="#2a43cf" />
      <circle cx="30" cy="10" r="6" fill="#ffffff" />
      <rect y="20" width="20" height="20" fill="#0e7a4e" />
      <path d="M0 20H20L0 40Z" fill="#a8e6b8" />
      <rect x="20" y="20" width="20" height="20" fill="#f4b51e" />
      <path d="M20 20H40A20 20 0 0 1 20 40Z" fill="#15171a" />
    </svg>
  );
}
