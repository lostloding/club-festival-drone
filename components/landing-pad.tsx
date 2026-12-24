export function LandingPad({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true">
      <circle cx="200" cy="200" r="196" fill="#143c98" />
      <circle cx="200" cy="200" r="168" fill="none" stroke="#fff" strokeWidth="10" />
      <circle cx="200" cy="200" r="112" fill="none" stroke="#ffc931" strokeWidth="14" strokeDasharray="70.4 17.6" />
      <circle cx="200" cy="200" r="46" fill="#ffc931" />
      <g stroke="#fff" strokeWidth="10" strokeLinecap="round">
        <path d="M200 32v40M200 328v40M32 200h40M328 200h40" />
      </g>
      <g stroke="#13233d" strokeWidth="9" strokeLinecap="round" fill="none">
        <path d="M182 182l36 36M218 182l-36 36" />
        <circle cx="176" cy="176" r="11" />
        <circle cx="224" cy="176" r="11" />
        <circle cx="176" cy="224" r="11" />
        <circle cx="224" cy="224" r="11" />
      </g>
    </svg>
  );
}
