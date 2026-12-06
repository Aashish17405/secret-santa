"use client";

const DESKTOP_BULBS = [
  {
    cx: 56,
    cy: 25,
    color: "#f6c96c",
    glow: "rgba(246,201,108,0.58)",
    anim: "animate-bulb-1",
  },
  {
    cx: 148,
    cy: 36,
    color: "#d6454e",
    glow: "rgba(214,69,78,0.52)",
    anim: "animate-bulb-2",
  },
  {
    cx: 244,
    cy: 29,
    color: "#f9dfa0",
    glow: "rgba(249,223,160,0.58)",
    anim: "animate-bulb-3",
  },
  {
    cx: 342,
    cy: 38,
    color: "#58c48d",
    glow: "rgba(88,196,141,0.48)",
    anim: "animate-bulb-1",
  },
  {
    cx: 440,
    cy: 28,
    color: "#f6c96c",
    glow: "rgba(246,201,108,0.58)",
    anim: "animate-bulb-2",
  },
  {
    cx: 538,
    cy: 37,
    color: "#d6454e",
    glow: "rgba(214,69,78,0.52)",
    anim: "animate-bulb-3",
  },
  {
    cx: 636,
    cy: 26,
    color: "#f9dfa0",
    glow: "rgba(249,223,160,0.58)",
    anim: "animate-bulb-1",
  },
  {
    cx: 734,
    cy: 38,
    color: "#f6c96c",
    glow: "rgba(246,201,108,0.58)",
    anim: "animate-bulb-2",
  },
  {
    cx: 832,
    cy: 29,
    color: "#58c48d",
    glow: "rgba(88,196,141,0.48)",
    anim: "animate-bulb-3",
  },
  {
    cx: 930,
    cy: 37,
    color: "#d6454e",
    glow: "rgba(214,69,78,0.52)",
    anim: "animate-bulb-1",
  },
  {
    cx: 1028,
    cy: 27,
    color: "#f9dfa0",
    glow: "rgba(249,223,160,0.58)",
    anim: "animate-bulb-2",
  },
  {
    cx: 1126,
    cy: 36,
    color: "#f6c96c",
    glow: "rgba(246,201,108,0.58)",
    anim: "animate-bulb-3",
  },
];

const MOBILE_BULBS = [
  {
    cx: 48,
    cy: 26,
    color: "#f6c96c",
    glow: "rgba(246,201,108,0.58)",
    anim: "animate-bulb-1",
  },
  {
    cx: 120,
    cy: 34,
    color: "#d6454e",
    glow: "rgba(214,69,78,0.52)",
    anim: "animate-bulb-2",
  },
  {
    cx: 196,
    cy: 25,
    color: "#f9dfa0",
    glow: "rgba(249,223,160,0.58)",
    anim: "animate-bulb-3",
  },
  {
    cx: 272,
    cy: 35,
    color: "#58c48d",
    glow: "rgba(88,196,141,0.48)",
    anim: "animate-bulb-1",
  },
  {
    cx: 348,
    cy: 27,
    color: "#f6c96c",
    glow: "rgba(246,201,108,0.58)",
    anim: "animate-bulb-2",
  },
];

export function FairyLightGarland() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative z-10 w-full overflow-hidden select-none"
    >
      {/* Mobile-proportioned garland (< sm) */}
      <div className="animate-garland-sway mx-auto block sm:hidden">
        <svg
          viewBox="0 0 396 54"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-12 w-full"
          preserveAspectRatio="xMidYMin slice"
        >
          <path
            d="M0 10 Q 99 34, 198 18 T 396 12"
            stroke="rgba(212, 175, 106, 0.38)"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M0 12 Q 99 36, 198 20 T 396 14"
            stroke="rgba(34, 92, 62, 0.52)"
            strokeWidth="5"
            strokeDasharray="3 9"
            strokeLinecap="round"
            fill="none"
          />
          {MOBILE_BULBS.map((bulb) => (
            <g key={bulb.cx}>
              <rect
                x={bulb.cx - 2.5}
                y={bulb.cy - 9}
                width="5"
                height="5"
                rx="1"
                fill="#7a6234"
              />
              <circle
                cx={bulb.cx}
                cy={bulb.cy + 2}
                r="14"
                fill={bulb.glow}
                className={bulb.anim}
                style={{
                  filter: "blur(6px)",
                  transformOrigin: `${bulb.cx}px ${bulb.cy + 2}px`,
                }}
              />
              <ellipse
                cx={bulb.cx}
                cy={bulb.cy + 1}
                rx="4.4"
                ry="6.2"
                fill={bulb.color}
                className={bulb.anim}
                style={{ transformOrigin: `${bulb.cx}px ${bulb.cy + 1}px` }}
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Tablet & Desktop garland (sm+) */}
      <div className="animate-garland-sway mx-auto hidden max-w-[1320px] sm:block">
        <svg
          viewBox="0 0 1184 58"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-13 w-full md:h-15"
          preserveAspectRatio="none"
        >
          <path
            d="M0 8 Q 100 32, 198 20 T 396 22 T 594 20 T 792 22 T 990 20 T 1184 10"
            stroke="rgba(212, 175, 106, 0.35)"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M0 10 Q 100 35, 198 22 T 396 24 T 594 22 T 792 24 T 990 22 T 1184 12"
            stroke="rgba(34, 92, 62, 0.5)"
            strokeWidth="5"
            strokeDasharray="3 10"
            strokeLinecap="round"
            fill="none"
          />
          {DESKTOP_BULBS.map((bulb) => (
            <g key={bulb.cx}>
              <rect
                x={bulb.cx - 2.5}
                y={bulb.cy - 9}
                width="5"
                height="5"
                rx="1"
                fill="#7a6234"
              />
              <circle
                cx={bulb.cx}
                cy={bulb.cy + 2}
                r="14"
                fill={bulb.glow}
                className={bulb.anim}
                style={{
                  filter: "blur(6px)",
                  transformOrigin: `${bulb.cx}px ${bulb.cy + 2}px`,
                }}
              />
              <ellipse
                cx={bulb.cx}
                cy={bulb.cy + 1}
                rx="4.2"
                ry="6"
                fill={bulb.color}
                className={bulb.anim}
                style={{ transformOrigin: `${bulb.cx}px ${bulb.cy + 1}px` }}
              />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
