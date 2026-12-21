/** The academy's mark: a cup of coffee, for Java and for a daily habit. */
export function Mark({ className, size }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} aria-hidden>
      <rect width="40" height="40" rx="10" fill="#2f6bea" />
      <path d="M11 18H26V24.500C26 28 23.500 30 20.500 30H16.500C13.500 30 11 28 11 24.500Z" fill="#ffffff" />
      <path d="M26 20H27.500A3.200 3.200 0 0 1 27.500 26.400H25.500" fill="none" stroke="#ffffff" strokeWidth="2.200" />
      <path d="M15.500 14.500V10.500M21.500 14.500V10.500" stroke="#ffffff" strokeWidth="2.200" strokeLinecap="round" />
    </svg>
  );
}
