import { cn } from '@/utils/format';

export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dvShield" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7867FF" />
          <stop offset="100%" stopColor="#27D7C5" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#dvShield)" fillOpacity="0.16" />
      <rect
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="9.25"
        stroke="url(#dvShield)"
        strokeWidth="1.5"
        strokeOpacity="0.7"
      />
      <path
        d="M18 7.5L26.5 11.2V17.4C26.5 22.4 22.9 26.8 18 28.5C13.1 26.8 9.5 22.4 9.5 17.4V11.2L18 7.5Z"
        stroke="url(#dvShield)"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="url(#dvShield)"
        fillOpacity="0.12"
      />
      <path
        d="M14.2 18.1L16.9 20.8L22.2 15.2"
        stroke="#27D7C5"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
