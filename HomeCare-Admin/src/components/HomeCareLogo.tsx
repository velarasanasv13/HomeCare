export function HomeCareLogo({ size = 36 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="48" height="48" rx="14" fill="#FFF0E6" />
        <path d="M24 10L9 22.5H13.5V36.5H21V27.5H27V36.5H34.5V22.5H39L24 10Z" fill="#0F172A" />
        <circle cx="34" cy="14" r="6" fill="#F97316" />
        <path d="M32 14L33.5 15.5L36.5 12.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div>
        <span className="text-lg font-bold tracking-tight text-[#0F172A]">Home</span>
        <span className="text-lg font-bold tracking-tight text-[#F97316]">Care</span>
      </div>
    </div>
  );
}
