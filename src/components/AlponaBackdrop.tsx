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
