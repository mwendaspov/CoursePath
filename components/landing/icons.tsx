export function LogoMark({ inverse = false, size = 30 }: { inverse?: boolean; size?: number }) {
  const ink = inverse ? "#FFFFFF" : "#15171C";
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none" aria-hidden="true">
      <path d="M5 22 H13 L21 9 H25" stroke={ink} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="5" cy="22" r="3.5" fill={ink} />
      <circle
        cx="25"
        cy="9"
        r="3.5"
        fill={inverse ? "var(--accent)" : "#FFFFFF"}
        stroke={inverse ? "#FFFFFF" : "var(--accent)"}
        strokeWidth="3"
      />
    </svg>
  );
}

export function ArrowRight() {
  return (
    <svg
      className="arrow"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}
