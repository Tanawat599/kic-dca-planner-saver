import { cn } from "@/lib/utils";

interface KicLogoProps {
  className?: string;
}

export function KicLogo({ className }: KicLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-white shadow-xs ring-1 ring-white/10 dark:bg-[#2563EB]">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 17.5L9.5 12L13 15.5L20 7.5"
            stroke="#10B981"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 7.5H20V12"
            stroke="#10B981"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 20.5H20"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-bold tracking-tight text-foreground">
            DCA Planner
          </span>
          <span className="rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#059669] dark:text-[#34D399]">
            KIC
          </span>
        </div>
        <p className="truncate text-xs text-muted-foreground">
          Kasetsart Investment Club
        </p>
      </div>
    </div>
  );
}
