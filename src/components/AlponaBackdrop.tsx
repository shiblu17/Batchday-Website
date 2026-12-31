import { motion } from "framer-motion";

const PETAL_COUNT_OUTER = 16;
const PETAL_COUNT_INNER = 12;
const DOT_COUNT = 32;

const SPARKLES = [
  { left: "8%", top: "22%", size: 5, delay: 0, dur: 4.2, color: "#fde047" },
  { left: "16%", top: "68%", size: 4, delay: 1.1, dur: 5.0, color: "#fef3c7" },
  { left: "26%", top: "14%", size: 6, delay: 0.6, dur: 4.6, color: "#fb923c" },
  { left: "34%", top: "78%", size: 4, delay: 1.8, dur: 5.4, color: "#fde047" },
  { left: "66%", top: "18%", size: 5, delay: 0.4, dur: 4.8, color: "#fef3c7" },
  { left: "74%", top: "74%", size: 6, delay: 1.5, dur: 5.2, color: "#fbbf24" },
  { left: "84%", top: "26%", size: 4, delay: 0.9, dur: 4.4, color: "#fdba74" },
  { left: "92%", top: "64%", size: 5, delay: 2.0, dur: 5.1, color: "#fde047" },
];

export function AlponaMandala({ className = "" }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 600 600"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      animate={{ rotate: 360 }}
      transition={{ duration: 110, repeat: Infinity, ease: "linear" }}
      aria-hidden="true"
    >
      {/* Outer decorative rings */}
      <circle cx="300" cy="300" r="286" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="6 10" strokeOpacity="0.55" />
      <circle cx="300" cy="300" r="268" stroke="#fff7ed" strokeWidth="2" strokeOpacity="0.4" />
      <circle cx="300" cy="300" r="256" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.45" />

      {/* Outer scalloped dot ring */}
      {Array.from({ length: DOT_COUNT }).map((_, i) => {
        const angle = (i * 360) / DOT_COUNT;
        return (
          <g key={`dot-${i}`} transform={`rotate(${angle} 300 300)`}>
            <circle cx="300" cy="22" r="3.8" fill={i % 2 === 0 ? "#fde047" : "#fff7ed"} fillOpacity="0.6" />
          </g>
        );
      })}

      {/* Outer 16-petal Bengali lotus ring */}
      {Array.from({ length: PETAL_COUNT_OUTER }).map((_, i) => {
        const angle = (i * 360) / PETAL_COUNT_OUTER;
        return (
          <g key={`outer-petal-${i}`} transform={`rotate(${angle} 300 300)`}>
            <path
              d="M300 44 C320 76 326 108 300 134 C274 108 280 76 300 44 Z"
              stroke="#fde68a"
              strokeWidth="2"
              fill="#fbbf24"
              fillOpacity="0.08"
              strokeOpacity="0.65"
            />
            <path
              d="M300 62 C310 82 313 102 300 118 C287 102 290 82 300 62 Z"
              stroke="#fff7ed"
              strokeWidth="1.2"
              strokeOpacity="0.55"
            />
            <circle cx="300" cy="58" r="2.6" fill="#fde047" fillOpacity="0.8" />
          </g>
        );
      })}

      {/* Mid geometric ring */}
      <circle cx="300" cy="300" r="168" stroke="#fff7ed" strokeWidth="2" strokeOpacity="0.45" />
      <circle cx="300" cy="300" r="158" stroke="#fbbf24" strokeWidth="1.2" strokeDasharray="4 6" strokeOpacity="0.6" />

      {/* Inner 12-petal kalka-inspired lotus ring */}
      {Array.from({ length: PETAL_COUNT_INNER }).map((_, i) => {
        const angle = (i * 360) / PETAL_COUNT_INNER;
        return (
          <g key={`inner-petal-${i}`} transform={`rotate(${angle} 300 300)`}>
            <path
              d="M300 144 C328 168 326 206 300 226 C274 206 272 168 300 144 Z"
              stroke="#fff7ed"
              strokeWidth="1.8"
              fill="#f59e0b"
              fillOpacity="0.09"
              strokeOpacity="0.6"
            />
            <path
              d="M300 166 Q312 184 300 204 Q288 184 300 166 Z"
              stroke="#fde047"
              strokeWidth="1.3"
              strokeOpacity="0.6"
            />
          </g>
        );
      })}

      {/* Core medallion */}
      <circle cx="300" cy="300" r="78" stroke="#fde68a" strokeWidth="2" strokeOpacity="0.55" />
      <circle cx="300" cy="300" r="64" stroke="#fff7ed" strokeWidth="1.4" strokeDasharray="3 5" strokeOpacity="0.5" />
      <circle cx="300" cy="300" r="34" stroke="#fbbf24" strokeWidth="1.8" fill="#fde047" fillOpacity="0.08" strokeOpacity="0.55" />
    </motion.svg>
  );
}

export function AlponaCorner({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path d="M0 0 L210 0 A210 210 0 0 1 0 210 Z" fill="#fbbf24" fillOpacity="0.05" />
      <path d="M0 190 A190 190 0 0 0 190 0" stroke="#fde68a" strokeWidth="2" strokeOpacity="0.48" />
      <path d="M0 165 A165 165 0 0 0 165 0" stroke="#fff7ed" strokeWidth="1.4" strokeDasharray="5 7" strokeOpacity="0.48" />
      <path d="M0 120 A120 120 0 0 0 120 0" stroke="#fbbf24" strokeWidth="2" strokeOpacity="0.5" />
      {[15, 35, 55, 75].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 0 0)`}>
          <path
            d="M120 0 C142 -12 162 -10 176 0 C162 10 142 12 120 0 Z"
            stroke="#fde68a"
            strokeWidth="1.5"
            fill="#fff7ed"
            fillOpacity="0.08"
            strokeOpacity="0.55"
          />
          <circle cx="152" cy="0" r="2.8" fill="#fde047" fillOpacity="0.65" />
        </g>
      ))}
      <circle cx="0" cy="0" r="68" stroke="#fff7ed" strokeWidth="1.6" strokeOpacity="0.45" />
      <circle cx="0" cy="0" r="38" fill="#fbbf24" fillOpacity="0.1" stroke="#fde68a" strokeWidth="1.8" strokeOpacity="0.55" />
    </svg>
  );
}

export function AlponaBorderRibbon() {
  return (
    <div
      className="relative w-full h-9 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      <div
        className="w-full h-full opacity-75"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='36' viewBox='0 0 96 36' fill='none'%3E%3Cpath d='M0 24 Q24 2 48 24 T96 24' stroke='%23fde68a' stroke-width='2' stroke-opacity='0.75'/%3E%3Cpath d='M0 30 Q24 10 48 30 T96 30' stroke='%23fff7ed' stroke-width='1.4' stroke-opacity='0.6'/%3E%3Ccircle cx='24' cy='10' r='3.2' fill='%23fde047' fill-opacity='0.85'/%3E%3Ccircle cx='48' cy='24' r='2.8' fill='%23fff7ed' fill-opacity='0.75'/%3E%3Ccircle cx='72' cy='10' r='3.2' fill='%23fde047' fill-opacity='0.85'/%3E%3Cpath d='M24 2 C28 6 28 12 24 15 C20 12 20 6 24 2 Z' stroke='%23fff7ed' stroke-width='1.1' stroke-opacity='0.65'/%3E%3Cpath d='M72 2 C76 6 76 12 72 15 C68 12 68 6 72 2 Z' stroke='%23fff7ed' stroke-width='1.1' stroke-opacity='0.65'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat-x",
          backgroundPosition: "center bottom",
        }}
      />
    </div>
  );
}

export function FestiveSparkles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {SPARKLES.map((sp, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            left: sp.left,
            top: sp.top,
            width: sp.size,
            height: sp.size,
            backgroundColor: sp.color,
            boxShadow: `0 0 12px 2px ${sp.color}`,
          }}
          animate={{
            y: [0, -14, 0],
            opacity: [0.25, 0.9, 0.25],
            scale: [0.85, 1.25, 0.85],
          }}
          transition={{
            duration: sp.dur,
            delay: sp.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

const FESTOON_BULBS = [
  { x: 60, y: 26, delay: 0.1 },
  { x: 140, y: 42, delay: 0.7 },
  { x: 220, y: 48, delay: 1.3 },
  { x: 300, y: 40, delay: 0.4 },
  { x: 380, y: 24, delay: 1.0 },
  { x: 460, y: 40, delay: 1.6 },
  { x: 540, y: 48, delay: 0.2 },
  { x: 620, y: 42, delay: 0.9 },
  { x: 700, y: 26, delay: 1.4 },
  { x: 780, y: 42, delay: 0.5 },
  { x: 860, y: 48, delay: 1.1 },
  { x: 940, y: 40, delay: 1.8 },
  { x: 1020, y: 24, delay: 0.3 },
  { x: 1100, y: 40, delay: 0.8 },
  { x: 1180, y: 48, delay: 1.5 },
  { x: 1260, y: 42, delay: 0.6 },
  { x: 1340, y: 26, delay: 1.2 },
];

export function FestoonLights() {
  return (
    <div className="absolute inset-x-0 top-0 h-24 overflow-hidden pointer-events-none select-none z-[1]" aria-hidden="true">
      <svg
        viewBox="0 0 1400 90"
        preserveAspectRatio="none"
        fill="none"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id="bulbGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="1" />
            <stop offset="35%" stopColor="#fbbf24" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Draped golden wire */}
        <path
          d="M0 10 Q190 76 380 22 T700 24 T1020 22 T1400 10"
          stroke="#fde68a"
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />

        {FESTOON_BULBS.map((b, i) => (
          <g key={i}>
            <line x1={b.x} y1={b.y - 6} x2={b.x} y2={b.y} stroke="#fde68a" strokeWidth="1" strokeOpacity="0.5" />
            <motion.circle
              cx={b.x}
              cy={b.y + 4}
              r={18}
              fill="url(#bulbGlow)"
              animate={{ opacity: [0.35, 0.85, 0.35] }}
              transition={{ duration: 2.8 + (i % 3) * 0.6, delay: b.delay, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.circle
              cx={b.x}
              cy={b.y + 4}
              r={3.5}
              fill="#fef9c3"
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2.8 + (i % 3) * 0.6, delay: b.delay, repeat: Infinity, ease: "easeInOut" }}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function JUCampusSilhouette() {
  return (
    <div className="absolute inset-x-0 bottom-7 h-28 sm:h-36 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      <svg
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        fill="none"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="juSilhouetteGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.16" />
            <stop offset="55%" stopColor="#3b0716" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#2c0510" stopOpacity="0.88" />
          </linearGradient>
        </defs>
        <path
          d="M0 160 L0 120 Q45 96 90 120 Q125 88 165 116 L210 118 L225 96 L248 96 L260 118 L340 118
             Q375 94 415 118 Q445 102 475 122 L570 122
             L595 72 L612 64 L624 122 L642 42 L658 34 L672 122
             L692 12 L714 12 L732 122
             L752 34 L768 42 L786 122 L800 64 L817 72 L842 122
             L945 122 Q980 96 1025 118 Q1065 86 1110 116
             L1165 118 L1182 92 L1205 92 L1220 118 L1280 118
             Q1325 90 1370 116 Q1405 100 1440 118 L1440 160 Z"
          fill="url(#juSilhouetteGrad)"
        />
        {/* Subtle golden rim outline along the campus skyline */}
        <path
          d="M0 120 Q45 96 90 120 Q125 88 165 116 L210 118 L225 96 L248 96 L260 118 L340 118
             Q375 94 415 118 Q445 102 475 122 L570 122
             L595 72 L612 64 L624 122 L642 42 L658 34 L672 122
             L692 12 L714 12 L732 122
             L752 34 L768 42 L786 122 L800 64 L817 72 L842 122
             L945 122 Q980 96 1025 118 Q1065 86 1110 116
             L1165 118 L1182 92 L1205 92 L1220 118 L1280 118
             Q1325 90 1370 116 Q1405 100 1440 118"
          stroke="#fde68a"
          strokeWidth="1.2"
          strokeOpacity="0.28"
        />
      </svg>
    </div>
  );
}

export function SilkTextureOverlay() {
  return (
    <>
      {/* Subtle handloom silk cross-weave grain */}
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none mix-blend-overlay"
        aria-hidden="true"
        style={{
          backgroundImage: `repeating-linear-gradient(45deg, rgba(254,243,199,0.5) 0, rgba(254,243,199,0.5) 1px, transparent 1px, transparent 10px),
                            repeating-linear-gradient(-45deg, rgba(254,243,199,0.35) 0, rgba(254,243,199,0.35) 1px, transparent 1px, transparent 10px)`,
        }}
      />
      {/* Deep royal vignette framing */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 42%, rgba(28, 3, 10, 0.55) 100%)",
        }}
      />
    </>
  );
}

export function SectionAlponaWatermark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="180" cy="180" r="165" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 8" />
      <circle cx="180" cy="180" r="142" stroke="currentColor" strokeWidth="1.8" />
      {Array.from({ length: 12 }).map((_, i) => (
        <g key={i} transform={`rotate(${i * 30} 180 180)`}>
          <path
            d="M180 34 C196 60 196 86 180 106 C164 86 164 60 180 34 Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <circle cx="180" cy="48" r="2.5" fill="currentColor" />
        </g>
      ))}
      <circle cx="180" cy="180" r="68" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="180" cy="180" r="32" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function RoyalPageHeader({
  badge,
  title,
  subtitle,
}: {
  badge?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#7F1130] via-[#540A20] to-[#2C0510] px-6 py-9 sm:py-11 text-center text-white shadow-xl shadow-primary/15 border border-amber-300/25 mb-8">
      <SilkTextureOverlay />
      <SectionAlponaWatermark className="absolute -top-16 -left-16 w-48 h-48 text-amber-200/[0.14] pointer-events-none" />
      <SectionAlponaWatermark className="absolute -bottom-20 -right-16 w-56 h-56 text-amber-200/[0.14] pointer-events-none" />
      <div className="relative z-10 max-w-xl mx-auto space-y-2.5">
        {badge && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 text-xs font-bold tracking-wide">
            {badge}
          </span>
        )}
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-sm">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-amber-50/85 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-5 opacity-60 pointer-events-none">
        <AlponaBorderRibbon />
      </div>
    </div>
  );
}
