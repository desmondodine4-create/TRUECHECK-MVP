export function BrandLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M14 2.5L4.5 6.4V13.4C4.5 19.35 8.55 24.78 14 26.2C19.45 24.78 23.5 19.35 23.5 13.4V6.4L14 2.5Z"
          fill="#E8F7ED"
          stroke="#16A34A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M10.2 14.1L12.75 16.65L18.1 11.3"
          stroke="#15803D"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-bold tracking-tight text-[#171717] text-lg leading-none">
        TRUECHECK
      </span>
    </span>
  );
}
