interface KathuLogoProps {
  size?: number;
  className?: string;
}

export function KathuLogo({ size = 32, className = "" }: KathuLogoProps) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 via-emerald-600/10 to-zinc-800 border border-emerald-400/25 shadow-sm shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Modern stylized 'K' ribbon / conversational arc */}
        <path
          d="M6.5 4.5V19.5"
          stroke="#34D399"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M17.5 5.2L9.5 12L17.5 18.8"
          stroke="#FAFAFA"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="17.5" cy="12" r="1.75" fill="#34D399" />
      </svg>
    </div>
  );
}
