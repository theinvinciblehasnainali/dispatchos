interface LogoProps {
  className?: string;
}

export function Logo({ className = 'w-6 h-6' }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="6"
        fill="#0A0C10"
        stroke="#262C3A"
        strokeWidth="2"
      />
      <rect x="6" y="7" width="13" height="4" rx="1" fill="#10B981" />
      <rect x="21" y="7" width="5" height="4" rx="1" fill="#1E2430" />
      <rect x="6" y="14" width="6" height="4" rx="1" fill="#1E2430" />
      <rect x="14" y="14" width="12" height="4" rx="1" fill="#38BDF8" />
      <rect x="6" y="21" width="9" height="4" rx="1" fill="#F59E0B" />
      <rect
        x="17"
        y="21"
        width="9"
        height="4"
        rx="1"
        fill="#F43F5E"
        opacity="0.85"
      />
      <line
        x1="19"
        y1="5"
        x2="19"
        y2="27"
        stroke="#F1F5F9"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}
