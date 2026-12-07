export default function Logo({ size = 40, text = true }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Winnie's Kitchen logo">
        <rect width="64" height="64" rx="18" fill="#0E3B2E" />
        <path d="M24 16c-3 3 3 5 0 9M32 14c-3 3 3 5 0 9M40 16c-3 3 3 5 0 9" stroke="#E8A317" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <rect x="14" y="29" width="36" height="5" rx="2.5" fill="#F7E9C4" />
        <path d="M17 36h30v3a13 13 0 0 1-13 13h-4a13 13 0 0 1-13-13z" fill="#E8A317" />
        <path d="M23 41l3 7 3-5 3 5 3-7" stroke="#0E3B2E" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {text && <span className="logo-text">Winnie's<small>Kitchen</small></span>}
    </span>
  );
}
