export function DcaGrowthIllustration() {
  const milestones = [
    { label: "Yr 2", principalHeight: 20, growthHeight: 3 },
    { label: "Yr 5", principalHeight: 42, growthHeight: 11 },
    { label: "Yr 10", principalHeight: 68, growthHeight: 34 },
    { label: "Yr 15", principalHeight: 90, growthHeight: 74 },
    { label: "Yr 20", principalHeight: 110, growthHeight: 128 },
  ];

  return (
    <div className="rounded-xl border border-border bg-surface-muted/40 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Illustrative Compounding Curve
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Steady monthly principal vs. accelerating compound growth over time
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0B1F3A] dark:bg-[#64748B]" />
            Recurring Principal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#10B981]" />
            Compound Growth
          </span>
        </div>
      </div>

      <svg
        viewBox="0 0 460 220"
        className="h-48 w-full"
        role="img"
        aria-label="Illustration showing recurring monthly investments accumulating principal and accelerating compound growth over 20 years"
      >
        {/* Subtle gridlines */}
        {[40, 85, 130, 175].map((y) => (
          <line
            key={y}
            x1="16"
            y1={y}
            x2="444"
            y2={y}
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeDasharray="3 3"
          />
        ))}

        {/* Stacked milestone bars */}
        {milestones.map((item, idx) => {
          const x = 36 + idx * 82;
          const barWidth = 44;
          const baseY = 186;
          const scaledPrincipal = item.principalHeight * 0.56;
          const scaledGrowth = item.growthHeight * 0.56;
          const principalY = baseY - scaledPrincipal;
          const growthY = principalY - scaledGrowth;

          return (
            <g key={item.label}>
              {/* Compound growth upper segment */}
              <rect
                x={x}
                y={growthY}
                width={barWidth}
                height={scaledGrowth}
                rx={4}
                fill="#10B981"
              />
              {/* Principal lower segment */}
              <rect
                x={x}
                y={principalY}
                width={barWidth}
                height={scaledPrincipal}
                rx={3}
                fill="#0B1F3A"
                className="dark:fill-[#475569]"
              />
              {/* X-axis label */}
              <text
                x={x + barWidth / 2}
                y={206}
                textAnchor="middle"
                className="fill-muted-foreground text-[11px] font-medium"
              >
                {item.label}
              </text>
            </g>
          );
        })}

        {/* Smooth trend curve connecting bar peaks */}
        <path
          d="M 58 171 Q 145 154, 222 128 T 386 52"
          fill="none"
          stroke="#2563EB"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {[
          { cx: 58, cy: 171 },
          { cx: 140, cy: 155 },
          { cx: 222, cy: 128 },
          { cx: 304, cy: 94 },
          { cx: 386, cy: 52 },
        ].map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.cx}
            cy={dot.cy}
            r="4"
            fill="#FFFFFF"
            stroke="#2563EB"
            strokeWidth="2.2"
          />
        ))}
      </svg>
    </div>
  );
}
