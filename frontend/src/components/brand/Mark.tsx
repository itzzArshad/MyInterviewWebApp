/** The academy's mark: a cup of coffee, for Java and for a daily habit. Follows the theme unless given colours. */
export function Mark({ className, size, fill = "var(--accent-strong)", ink = "var(--on-strong)" }: { className?: string; size?: number; fill?: string; ink?: string }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} aria-hidden>
      <rect width="40" height="40" rx="10" fill={fill} />
      <path d="M11 18H26V24.500C26 28 23.500 30 20.500 30H16.500C13.500 30 11 28 11 24.500Z" fill={ink} />
      <path d="M26 20H27.500A3.200 3.200 0 0 1 27.500 26.400H25.500" fill="none" stroke={ink} strokeWidth="2.200" />
      <path d="M15.500 14.500V10.500M21.500 14.500V10.500" stroke={ink} strokeWidth="2.200" strokeLinecap="round" />
    </svg>
  );
}
