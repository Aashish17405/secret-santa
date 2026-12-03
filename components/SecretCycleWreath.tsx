"use client";

interface SecretCycleWreathProps {
  participantCount: number;
  isValid: boolean;
  dispatching: boolean;
  completedOk: boolean;
}

/**
 * Animated SVG Yuletide Cycle Ring that visualizes N participants forming a single
 * unbroken gift-giving loop — never revealing pairings, only proving completeness.
 */
export function SecretCycleWreath({
  participantCount,
  isValid,
  dispatching,
  completedOk,
}: SecretCycleWreathProps) {
  const nodeCount = Math.min(Math.max(participantCount, 3), 14);
  const cx = 64;
  const cy = 64;
  const radius = 44;

  const nodes = Array.from({ length: nodeCount }, (_, idx) => {
    const angle = (idx / nodeCount) * Math.PI * 2 - Math.PI / 2;
    return {
      idx,
      x: Number((cx + radius * Math.cos(angle)).toFixed(2)),
      y: Number((cy + radius * Math.sin(angle)).toFixed(2)),
      isCrimson: idx % 2 === 1,
    };
  });

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32">
      {/* Soft warm candle halo */}
      <div
        aria-hidden="true"
        className={`absolute inset-2 rounded-full blur-xl transition-opacity duration-500 ${
          completedOk
            ? "bg-emerald-glow/25 opacity-100"
            : isValid
              ? "bg-gold/20 opacity-90"
              : "bg-crimson/15 opacity-55"
        }`}
      />

      <svg
        viewBox="0 0 128 128"
        className="relative h-full w-full"
        aria-label={`Secret Santa cycle ring for ${participantCount} guests`}
      >
        {/* Outer evergreen wreath ring */}
        <circle
          cx={cx}
          cy={cy}
          r={radius + 6}
          fill="none"
          stroke="rgba(36, 94, 64, 0.55)"
          strokeWidth="7"
          strokeDasharray="4 6"
          strokeLinecap="round"
        />

        {/* Inner golden unbroken cycle loop */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={
            completedOk
              ? "#4cc38a"
              : isValid
                ? "rgba(239, 208, 147, 0.72)"
                : "rgba(212, 175, 106, 0.25)"
          }
          strokeWidth="1.75"
          strokeDasharray={dispatching ? "6 4" : "3 3"}
          className={dispatching || isValid ? "animate-wreath-orbit" : ""}
          style={{ transformOrigin: "64px 64px" }}
        />

        {/* Participant ornament nodes around the ring */}
        {nodes.map((node) => (
          <g key={node.idx}>
            <circle
              cx={node.x}
              cy={node.y}
              r={isValid ? 4.3 : 3.4}
              fill={
                completedOk
                  ? "#4cc38a"
                  : isValid
                    ? node.isCrimson
                      ? "#c52834"
                      : "#efd093"
                    : "#193a2b"
              }
              stroke="#06120d"
              strokeWidth="1.5"
            />
          </g>
        ))}

        {/* Top North Star */}
        <path
          d="M64 4 L66.2 9.2 L71.6 9.6 L67.4 13.1 L68.8 18.4 L64 15.4 L59.2 18.4 L60.6 13.1 L56.4 9.6 L61.8 9.2 Z"
          fill="#efd093"
          opacity={isValid || completedOk ? 1 : 0.45}
        />
      </svg>

      {/* Center numeric readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl font-bold leading-none text-ivory sm:text-[1.7rem]">
          {participantCount}
        </span>
        <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-gold">
          {participantCount === 1 ? "Guest" : "Cycle"}
        </span>
      </div>
    </div>
  );
}
