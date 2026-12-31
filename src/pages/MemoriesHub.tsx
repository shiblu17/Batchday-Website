import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  Utensils,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Pause,
  CheckCircle2,
  Circle,
  Award,
  Trophy,
  Users,
  Plus,
  Heart,
  Share2,
  Download,
  Loader2,
  Radio,
  Music,
  Compass,
  Flame,
  Send,
  Coffee,
  Check,
  Disc,
  Bookmark,
  Pin,
  Tag,
  ThumbsUp,
  FileText,
  RotateCcw,
  Sliders,
  Camera,
  Layers,
  Sparkle,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import confetti from "canvas-confetti";

// ==========================================
// 1. AUTHENTIC TERRACOTTA SIDE BORDERS
// ==========================================
const TerracottaSideBorder = ({ side }: { side: "left" | "right" }) => (
  <div
    className={`fixed top-0 bottom-0 ${
      side === "left" ? "left-0" : "right-0"
    } w-3.5 sm:w-5.5 opacity-90 dark:opacity-40 pointer-events-none select-none z-30 overflow-hidden`}
  >
    <svg className="w-full h-full" viewBox="0 0 24 600" preserveAspectRatio="none" fill="none">
      <defs>
        <pattern id={`terracotta-alpona-${side}`} width="24" height="48" patternUnits="userSpaceOnUse">
          {side === "left" ? (
            <>
              {/* Solid base strip */}
              <rect x="0" y="0" width="5" height="48" fill="#5E1609" />
              {/* Terracotta arch scallops curving inward */}
              <path d="M5 0 C16 0, 24 12, 24 24 C24 36, 16 48, 5 48 Z" fill="#99321D" />
              <path d="M5 6 C14 6, 20 15, 20 24 C20 33, 14 42, 5 42 Z" fill="#BF472C" />
              <path d="M5 12 C11 12, 15 18, 15 24 C15 30, 11 36, 5 36 Z" fill="#752011" />
              {/* White floral accent dots */}
              <circle cx="10" cy="24" r="2.2" fill="#FFFFFF" opacity="0.95" />
              <circle cx="15" cy="14" r="1.3" fill="#FFEAE4" opacity="0.8" />
              <circle cx="15" cy="34" r="1.3" fill="#FFEAE4" opacity="0.8" />
            </>
          ) : (
            <>
              {/* Right side mirrored */}
              <rect x="19" y="0" width="5" height="48" fill="#5E1609" />
              <path d="M19 0 C8 0, 0 12, 0 24 C0 36, 8 48, 19 48 Z" fill="#99321D" />
              <path d="M19 6 C10 6, 4 15, 4 24 C4 33, 10 42, 19 42 Z" fill="#BF472C" />
              <path d="M19 12 C13 12, 9 18, 9 24 C9 30, 13 36, 19 36 Z" fill="#752011" />
              <circle cx="14" cy="24" r="2.2" fill="#FFFFFF" opacity="0.95" />
              <circle cx="9" cy="14" r="1.3" fill="#FFEAE4" opacity="0.8" />
              <circle cx="9" cy="34" r="1.3" fill="#FFEAE4" opacity="0.8" />
            </>
          )}
        </pattern>
      </defs>
      <rect width="24" height="100%" fill={`url(#terracotta-alpona-${side})`} />
    </svg>
  </div>
);

// ==========================================
// 1.1 CENTRAL MANDALA WATERMARK (DELICATE, FAINT, ELEGANT TRADITIONAL ALPONA)
// ==========================================
const CenterMandalaPattern = () => (
  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-68 h-68 sm:w-84 sm:h-84 pointer-events-none select-none z-0">
    <svg viewBox="0 0 320 320" className="w-full h-full text-[#B58248] opacity-20 dark:opacity-15" fill="none">
      {/* Concentric rings */}
      <circle cx="160" cy="160" r="148" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 3" />
      <circle cx="160" cy="160" r="134" stroke="currentColor" strokeWidth="1" />
      <circle cx="160" cy="160" r="120" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 3" />
      <circle cx="160" cy="160" r="102" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="160" cy="160" r="82" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 3" />
      <circle cx="160" cy="160" r="68" stroke="currentColor" strokeWidth="1" />

      {/* 16 Graceful Lotus Petals (Curved Alpona Motif, No Harsh Spoke Lines) */}
      {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 160 160)`}>
          <path
            d="M160 26 C168 56, 174 84, 160 102 C146 84, 152 56, 160 26 Z"
            fill="currentColor"
            opacity="0.3"
          />
          <circle cx="160" cy="22" r="2" fill="currentColor" opacity="0.6" />
        </g>
      ))}

      {/* 16 Secondary Soft Inner Scallop Petals */}
      {[11.25, 33.75, 56.25, 78.75, 101.25, 123.75, 146.25, 168.75, 191.25, 213.75, 236.25, 258.75, 281.25, 303.75, 326.25, 348.75].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 160 160)`}>
          <path
            d="M160 52 C165 72, 170 88, 160 102 C150 88, 155 72, 160 52 Z"
            fill="currentColor"
            opacity="0.2"
          />
        </g>
      ))}

      {/* Outer Fine Scalloped Ring */}
      <circle cx="160" cy="160" r="140" stroke="currentColor" strokeWidth="0.6" strokeDasharray="4 4" />
    </svg>
  </div>
);

// ==========================================
// 1.2 12 HIGH-FIDELITY DISH ILLUSTRATION ICONS
// ==========================================
const KalijiraIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <ellipse cx="32" cy="52" rx="20" ry="5.5" fill="#262626" opacity="0.25" />
    <path d="M16 52 C18 48, 46 48, 48 52 C45 55, 19 55, 16 52 Z" fill="#18181b" />
    <circle cx="22" cy="50" r="2.2" fill="#27272a" />
    <circle cx="28" cy="48" r="2.5" fill="#09090b" />
    <circle cx="34" cy="49" r="2.8" fill="#18181b" />
    <circle cx="40" cy="51" r="2.3" fill="#27272a" />
    <circle cx="25" cy="52" r="2" fill="#3f3f46" />
    <circle cx="38" cy="53" r="2" fill="#09090b" />
    <circle cx="31" cy="53" r="2.4" fill="#18181b" />
    <circle cx="19" cy="53" r="1.8" fill="#27272a" />
    <circle cx="44" cy="52" r="1.8" fill="#3f3f46" />
    <path d="M32 50 Q31 34 32 24" stroke="#4ade80" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M32 30 C22 28, 14 18, 18 12 C24 12, 30 20, 32 28 Z" fill="#22c55e" />
    <path d="M31 29 C25 24, 20 18, 20 15" stroke="#86efac" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M32 26 C42 24, 50 16, 46 10 C40 10, 34 18, 32 24 Z" fill="#16a34a" />
    <path d="M33 25 C39 21, 44 16, 44 13" stroke="#86efac" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const ShutkiIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <path d="M10 32 C16 20, 44 22, 54 32 C44 42, 16 44, 10 32 Z" fill="#b4834b" />
    <path d="M12 32 C17 22, 42 24, 52 32 C42 40, 17 42, 12 32 Z" fill="#cfa36b" />
    <path d="M18 34 C26 38, 40 38, 48 32 C40 35, 26 35, 18 34 Z" fill="#e7c897" />
    <path d="M30 22 C34 16, 40 18, 42 23 Z" fill="#966835" />
    <path d="M28 42 C32 46, 38 45, 39 41 Z" fill="#966835" />
    <path d="M12 32 L4 24 L7 32 L4 40 Z" fill="#966835" />
    <path d="M44 26 C42 30, 42 34, 44 38" stroke="#785025" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="48" cy="29" r="2.2" fill="#3e2723" />
    <circle cx="48.5" cy="28.5" r="0.7" fill="#ffffff" />
    <path d="M22 28 L20 36 M28 27 L26 37 M34 27 L32 37 M40 28 L38 36" stroke="#966835" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
  </svg>
);

const ShorishaIlishIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <ellipse cx="32" cy="34" rx="20" ry="16" fill="#d97706" />
    <ellipse cx="32" cy="32" rx="20" ry="15" fill="#f59e0b" />
    <ellipse cx="32" cy="31" rx="18" ry="13" fill="#fbbf24" />
    <ellipse cx="32" cy="31" rx="6" ry="4.5" fill="#92400e" />
    <ellipse cx="32" cy="30" rx="4.5" ry="3.5" fill="#78350f" />
    <path d="M18 30 C22 24, 42 24, 46 30 C40 34, 24 34, 18 30 Z" fill="#fde047" opacity="0.6" />
    <circle cx="24" cy="28" r="1.5" fill="#b45309" />
    <circle cx="38" cy="33" r="1.2" fill="#b45309" />
    <circle cx="28" cy="34" r="1" fill="#b45309" />
    <path d="M14 18 L15.5 22 L19.5 23.5 L15.5 25 L14 29 L12.5 25 L8.5 23.5 L12.5 22 Z" fill="#fbbf24" />
    <path d="M48 14 L49 17 L52 18 L49 19 L48 22 L47 19 L44 18 L47 17 Z" fill="#fde047" />
  </svg>
);

const TakiMachIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <path d="M12 32 C18 18, 44 20, 52 32 C44 44, 18 46, 12 32 Z" fill="#3b82f6" />
    <path d="M14 32 C19 21, 42 22, 50 32 C42 42, 19 43, 14 32 Z" fill="#60a5fa" />
    <path d="M26 21 C30 14, 38 16, 42 22 Z" fill="#fbbf24" />
    <path d="M26 43 C30 48, 36 47, 38 42 Z" fill="#fbbf24" />
    <path d="M14 32 L6 22 L9 32 L6 42 Z" fill="#fbbf24" />
    <circle cx="44" cy="28" r="3" fill="#1e293b" />
    <circle cx="45" cy="27" r="1" fill="#ffffff" />
    <path d="M24 30 Q28 28 32 30 M28 35 Q32 33 36 35" stroke="#2563eb" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const DalVortaIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <path d="M12 28 C12 28, 14 48, 32 48 C50 48, 52 28, 52 28 Z" fill="#9a3412" />
    <path d="M10 28 C10 26, 54 26, 54 28 C54 30, 10 30, 10 28 Z" fill="#c2410c" />
    <ellipse cx="32" cy="28" rx="19" ry="6" fill="#f59e0b" />
    <ellipse cx="32" cy="28" rx="16" ry="4.5" fill="#facc15" />
    <circle cx="28" cy="27" r="1.8" fill="#15803d" />
    <circle cx="31" cy="29" r="1.5" fill="#16a34a" />
    <circle cx="35" cy="27" r="1.6" fill="#15803d" />
    <path d="M30 26 Q34 27 38 26" stroke="#dc2626" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const AluVortaIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <ellipse cx="32" cy="34" rx="18" ry="16" fill="#ca8a04" />
    <ellipse cx="32" cy="33" rx="17" ry="15" fill="#eab308" />
    <ellipse cx="31" cy="31" rx="15" ry="13" fill="#fde047" />
    <circle cx="26" cy="28" r="1.6" fill="#78350f" />
    <circle cx="36" cy="30" r="1.8" fill="#78350f" />
    <circle cx="30" cy="37" r="1.5" fill="#78350f" />
    <circle cx="34" cy="24" r="1.3" fill="#15803d" />
    <circle cx="24" cy="35" r="1.5" fill="#16a34a" />
    <circle cx="38" cy="36" r="1.2" fill="#b91c1c" />
    <path d="M28 32 Q31 34 33 31" stroke="#92400e" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const BegunPoraIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <path d="M46 14 C44 18, 40 22, 38 24 C40 26, 44 26, 46 25 Z" fill="#15803d" />
    <path d="M48 10 C46 12, 46 14, 46 16" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M38 24 C44 28, 48 38, 40 48 C32 56, 18 52, 14 42 C10 32, 22 22, 38 24 Z" fill="#581c87" />
    <path d="M36 26 C41 30, 44 38, 38 46 C31 53, 20 49, 16 41 C13 32, 23 24, 36 26 Z" fill="#6b21a8" />
    <path d="M24 34 Q28 36 30 32" stroke="#1e1b4b" strokeWidth="2" strokeLinecap="round" />
    <path d="M20 42 Q26 44 29 40" stroke="#1e1b4b" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="34" cy="44" r="1.5" fill="#f59e0b" />
  </svg>
);

const MorichPoraIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <path d="M48 18 Q38 28 22 46 C18 42, 24 28, 44 16 Z" fill="#dc2626" />
    <path d="M48 18 C50 16, 52 14, 54 12" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
    <path d="M18 20 Q28 32 46 46 C42 50, 28 42, 16 22 Z" fill="#16a34a" />
    <path d="M18 20 C16 18, 14 16, 12 14" stroke="#166534" strokeWidth="2" strokeLinecap="round" />
    <circle cx="30" cy="34" r="1.8" fill="#450a0a" />
    <circle cx="34" cy="38" r="1.5" fill="#052e16" />
  </svg>
);

const ChinabadamIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <path d="M16 42 C12 36, 14 26, 22 24 C28 22, 28 28, 34 26 C40 24, 46 30, 44 38 C42 46, 34 46, 28 42 C24 40, 20 46, 16 42 Z" fill="#d97706" />
    <path d="M18 41 C15 36, 16 28, 23 26 C28 24, 28 29, 34 28 C39 26, 44 31, 42 38 C40 44, 33 44, 28 41 C24 39, 21 44, 18 41 Z" fill="#f59e0b" />
    <path d="M22 28 Q24 36 22 40 M32 30 Q34 36 32 42 M38 32 Q40 38 38 42" stroke="#b45309" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="2 3" />
    <ellipse cx="46" cy="46" rx="7" ry="5" fill="#991b1b" />
    <ellipse cx="46" cy="45" rx="5.5" ry="4" fill="#b91c1c" />
  </svg>
);

const PepeVortaIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <ellipse cx="28" cy="30" rx="14" ry="18" fill="#65a30d" transform="rotate(-15 28 30)" />
    <ellipse cx="27" cy="29" rx="12" ry="16" fill="#84cc16" transform="rotate(-15 27 29)" />
    <ellipse cx="42" cy="38" rx="14" ry="18" fill="#15803d" transform="rotate(35 42 38)" />
    <ellipse cx="42" cy="38" rx="12" ry="16" fill="#ea580c" transform="rotate(35 42 38)" />
    <ellipse cx="42" cy="38" rx="9" ry="13" fill="#f97316" transform="rotate(35 42 38)" />
    <ellipse cx="42" cy="38" rx="5" ry="9" fill="#fed7aa" transform="rotate(35 42 38)" />
    <circle cx="41" cy="35" r="1.3" fill="#18181b" />
    <circle cx="43" cy="38" r="1.3" fill="#18181b" />
    <circle cx="42" cy="41" r="1.3" fill="#18181b" />
    <circle cx="40" cy="38" r="1.1" fill="#27272a" />
  </svg>
);

const BorbotiIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <path d="M14 48 C16 32, 28 18, 48 16" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />
    <path d="M18 52 C20 36, 32 22, 52 20" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M12 44 C16 28, 30 16, 46 14" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
    <circle cx="28" cy="30" r="2" fill="#14532d" />
    <circle cx="38" cy="22" r="2" fill="#14532d" />
  </svg>
);

const DimVortaIcon = () => (
  <svg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" viewBox="0 0 64 64" fill="none">
    <ellipse cx="32" cy="34" rx="19" ry="15" fill="#f1f5f9" />
    <ellipse cx="32" cy="33" rx="18" ry="14" fill="#ffffff" />
    <ellipse cx="32" cy="33" rx="10" ry="8" fill="#f59e0b" />
    <ellipse cx="32" cy="32" rx="9" ry="7" fill="#fbbf24" />
    <circle cx="29" cy="30" r="1.2" fill="#15803d" />
    <circle cx="34" cy="33" r="1.4" fill="#991b1b" />
    <circle cx="31" cy="35" r="1.1" fill="#78350f" />
    <path d="M28 32 Q32 31 35 34" stroke="#d97706" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

// ==========================================
// 2. 12 VORTA LIST (LINKED TO CUSTOM ILLUSTRATIONS)
// ==========================================
const VORTA_LIST = [
  { name: "Kalijira Vorta", icon: KalijiraIcon },
  { name: "Shutki Vorta", icon: ShutkiIcon },
  { name: "Shorisha Ilish Vorta", icon: ShorishaIlishIcon },
  { name: "Taki Fish Vorta", icon: TakiMachIcon },
  { name: "Dal Vorta", icon: DalVortaIcon },
  { name: "Potato Vorta", icon: AluVortaIcon },
  { name: "Roasted Eggplant Vorta", icon: BegunPoraIcon },
  { name: "Roasted Chili Vorta", icon: MorichPoraIcon },
  { name: "Peanut Vorta", icon: ChinabadamIcon },
  { name: "Papaya Vorta", icon: PepeVortaIcon },
  { name: "Yardlong Bean Vorta", icon: BorbotiIcon },
  { name: "Egg Vorta", icon: DimVortaIcon },
];

// ==========================================
// 3. BOTTOLA ICONIC MEALS (POLAROIDS)
// ==========================================
const BOTTOLA_ITEMS = [
  {
    id: "bf_1",
    title: "Khichuri & 20 Types of Vorta",
    desc: "Bottola's signature special meal — an endless hangout staple day and night.",
    votes: 412,
    icon: "🍛",
    tag: "Signature",
    tapeColor: "#f59e0b",
    rotation: "-rotate-2",
  },
  {
    id: "bf_2",
    title: "Karai Duck Curry",
    desc: "Bottola's winter-night showstopper, served with steaming bhuna khichuri.",
    votes: 389,
    icon: "🍲",
    tag: "Winter Special",
    tapeColor: "#ef4444",
    rotation: "rotate-1",
  },
  {
    id: "bf_3",
    title: "Hilsa Bhuna & Fried Eggplant",
    desc: "Crispy eggplant fry paired with the authentic taste of Padma hilsa.",
    votes: 310,
    icon: "🐟",
    tag: "Popular",
    tapeColor: "#3b82f6",
    rotation: "-rotate-1",
  },
  {
    id: "bf_4",
    title: "Murad Chattar Malai Tea & Piyaju",
    desc: "The classic, dependable evening hangout spot.",
    votes: 456,
    icon: "☕",
    tag: "Adda Special",
    tapeColor: "#10b981",
    rotation: "rotate-2",
  },
  {
    id: "bf_5",
    title: "Tarzan Point Chicken Shawarma",
    desc: "Favorite rolls and shawarma by the breezy lakeside after bunking class.",
    votes: 278,
    icon: "🌯",
    tag: "Street Bites",
    tapeColor: "#f97316",
    rotation: "-rotate-2",
  },
  {
    id: "bf_6",
    title: "Cafeteria Hot Singara",
    desc: "Red tea and crispy singaras during morning class breaks.",
    votes: 395,
    icon: "🥟",
    tag: "Budget Favorite",
    tapeColor: "#eab308",
    rotation: "rotate-1",
  },
  {
    id: "bf_7",
    title: "Prantik Gate Spicy Fuchka",
    desc: "Tangy tamarind-water fuchka with friends along the lake.",
    votes: 340,
    icon: "🌶️",
    tag: "Evening Special",
    tapeColor: "#dc2626",
    rotation: "-rotate-1",
  },
  {
    id: "bf_8",
    title: "Dairy Gate Sweet Yogurt",
    desc: "The timeless sweet treat for post-exam celebrations and Batch Day.",
    votes: 285,
    icon: "🍧",
    tag: "Dessert",
    tapeColor: "#a855f7",
    rotation: "rotate-2",
  },
];

// ==========================================
// 4. BUCKET LIST DATA
// ==========================================
const INITIAL_BUCKET_ITEMS = [
  {
    id: "bk_1",
    text: "Watch migratory birds at the lake on a foggy winter morning",
    doneCount: 421,
    category: "Nature",
    color: "bg-[#fff9db] text-amber-950 border-amber-300",
    pinColor: "bg-red-500",
    tapeColor: "#f59e0b",
  },
  {
    id: "bk_2",
    text: "Try 10 kinds of vorta in one sitting at Bottola",
    doneCount: 385,
    category: "Food",
    color: "bg-[#eefbee] text-emerald-950 border-emerald-300",
    pinColor: "bg-emerald-600",
    tapeColor: "#10b981",
  },
  {
    id: "bk_3",
    text: "Watch an open-air play at Muktamancha on a winter night",
    doneCount: 442,
    category: "Culture",
    color: "bg-[#fff0f3] text-rose-950 border-rose-300",
    pinColor: "bg-purple-600",
    tapeColor: "#f43f5e",
  },
  {
    id: "bk_4",
    text: "Ride the last Transport bus back to the city singing all the way",
    doneCount: 367,
    category: "Travel",
    color: "bg-[#edf7ff] text-sky-950 border-sky-300",
    pinColor: "bg-blue-600",
    tapeColor: "#0ea5e9",
  },
  {
    id: "bk_5",
    text: "Play guitar at midnight on the Shaheed Minar steps",
    doneCount: 410,
    category: "Hangout",
    color: "bg-[#f5eeff] text-purple-950 border-purple-300",
    pinColor: "bg-rose-500",
    tapeColor: "#8b5cf6",
  },
  {
    id: "bk_6",
    text: "Bunk class and drink malai tea with friends at Tarzan Point",
    doneCount: 489,
    category: "Hangout",
    color: "bg-[#fff8ea] text-amber-950 border-amber-300",
    pinColor: "bg-amber-600",
    tapeColor: "#d97706",
  },
  {
    id: "bk_7",
    text: "Pretend to study at the Central Library and fall fast asleep",
    doneCount: 398,
    category: "Academic",
    color: "bg-[#f0fbfb] text-teal-950 border-teal-300",
    pinColor: "bg-teal-600",
    tapeColor: "#14b8a6",
  },
  {
    id: "bk_8",
    text: "Watch a crimson sunset from the cafeteria rooftop or field",
    doneCount: 430,
    category: "Memory",
    color: "bg-[#fff3eb] text-orange-950 border-orange-300",
    pinColor: "bg-orange-600",
    tapeColor: "#f97316",
  },
  {
    id: "bk_9",
    text: "Loop the entire campus on a single rickshaw ringing the bell",
    doneCount: 356,
    category: "Adventure",
    color: "bg-[#f4fce8] text-lime-950 border-lime-300",
    pinColor: "bg-lime-600",
    tapeColor: "#84cc16",
  },
  {
    id: "bk_10",
    text: "Take a group photo with batchmates in front of Amar Ekushey & Joy Bangla",
    doneCount: 478,
    category: "Photo",
    color: "bg-[#fff0f6] text-pink-950 border-pink-300",
    pinColor: "bg-red-600",
    tapeColor: "#ec4899",
  },
];

// ==========================================
// 5. YEARBOOK CATEGORIES
// ==========================================
interface Nominee {
  id: string;
  name: string;
  dept: string;
  votes: number;
}

interface YearbookCategory {
  id: string;
  title: string;
  emoji: string;
  description: string;
  tapeColor: string;
  rotation: string;
  nominees: Nominee[];
}

const INITIAL_YEARBOOK: YearbookCategory[] = [
  {
    id: "yb_night_owl",
    title: "Night Owl Legend",
    emoji: "🌙",
    description: "Always found at Shaheed Minar or Bottola at 3 AM",
    tapeColor: "#3b82f6",
    rotation: "-rotate-1",
    nominees: [
      { id: "nom_1", name: "Tanvir Ahmed", dept: "CSE", votes: 48 },
      { id: "nom_2", name: "Rakib Hasan", dept: "English", votes: 36 },
      { id: "nom_3", name: "Asif Iqbal", dept: "Physics", votes: 29 },
    ],
  },
  {
    id: "yb_note_savior",
    title: "Note King & Savior",
    emoji: "📚",
    description: "Whose notebook saved the entire class the night before exams",
    tapeColor: "#10b981",
    rotation: "rotate-2",
    nominees: [
      { id: "nom_4", name: "Sadia Islam", dept: "Pharmacy", votes: 62 },
      { id: "nom_5", name: "Afrin Sultana", dept: "Economics", votes: 41 },
    ],
  },
  {
    id: "yb_rockstar",
    title: "Campus Rockstar",
    emoji: "🎸",
    description: "Drew a wave of cheers the moment they stepped on Muktamancha with a guitar",
    tapeColor: "#8b5cf6",
    rotation: "-rotate-2",
    nominees: [
      { id: "nom_6", name: "Abir Raihan", dept: "Drama & Dramatics", votes: 55 },
      { id: "nom_7", name: "Sohanur Rahman", dept: "IBA", votes: 34 },
    ],
  },
  {
    id: "yb_tea_addict",
    title: "24/7 Tea Addict",
    emoji: "☕",
    description: "Runs on Murad Chattar malai tea instead of blood",
    tapeColor: "#f59e0b",
    rotation: "rotate-1",
    nominees: [
      { id: "nom_8", name: "Mehedi Hasan", dept: "Geography", votes: 51 },
      { id: "nom_9", name: "Nabil Ahmed", dept: "Mathematics", votes: 38 },
    ],
  },
  {
    id: "yb_sleeper",
    title: "Eternal Sleepyhead",
    emoji: "😴",
    description: "Fast asleep the very minute a lecture started",
    tapeColor: "#64748b",
    rotation: "-rotate-1",
    nominees: [
      { id: "nom_10", name: "Jubayer Al Mamun", dept: "Chemistry", votes: 45 },
      { id: "nom_11", name: "Farhan Sajid", dept: "Zoology", votes: 39 },
    ],
  },
  {
    id: "yb_bcs",
    title: "Future BCS Boss",
    emoji: "💼",
    description: "Desk stacked with MP3 guides and digests since freshman year",
    tapeColor: "#ef4444",
    rotation: "rotate-2",
    nominees: [
      { id: "nom_12", name: "Saiful Islam", dept: "Gov & Politics", votes: 58 },
      { id: "nom_13", name: "Kamrul Hasan", dept: "International Relations", votes: 44 },
    ],
  },
];

// ==========================================
// 6. CASSETTE SOUNDSCAPES
// ==========================================
const SOUNDSCAPES = [
  { id: "birds", name: "Winter Migratory Birdsong", icon: "🦆", track: "Side A • 01", type: "chirp" },
  { id: "rickshaw", name: "Prantik Gate Rickshaw Bells", icon: "🚲", track: "Side A • 02", type: "bell" },
  { id: "drums", name: "Muktamancha Drums & Khol", icon: "🥁", track: "Side B • 01", type: "drum" },
  { id: "guitar", name: "Shaheed Minar Midnight Chords", icon: "🎸", track: "Side B • 02", type: "guitar" },
];

export default function MemoriesHub() {
  const [activeTab, setActiveTab] = useState<"bottola" | "audio" | "bucket" | "yearbook">("bottola");

  // 1. Food Meter States
  const [foodItems, setFoodItems] = useState(BOTTOLA_ITEMS);
  const [checkedVortas, setCheckedVortas] = useState<string[]>([]);
  const [foodVoted, setFoodVoted] = useState<Record<string, boolean>>({});

  // 2. Bucket List States
  const [bucketItems, setBucketItems] = useState(INITIAL_BUCKET_ITEMS);
  const [userCheckedBuckets, setUserCheckedBuckets] = useState<Record<string, boolean>>({});
  const [newBucketText, setNewBucketText] = useState("");

  // 3. Yearbook States
  const [yearbook, setYearbook] = useState(INITIAL_YEARBOOK);
  const [votedNominees, setVotedNominees] = useState<Record<string, boolean>>({});
  const [nominateModalOpen, setNominateModalOpen] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [nomineeName, setNomineeName] = useState("");
  const [nomineeDept, setNomineeDept] = useState("");

  // 4. Cassette & Audio Recorder States
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [audioNoteAuthor, setAudioNoteAuthor] = useState("");
  const [audioNoteTitle, setAudioNoteTitle] = useState("");
  const [voiceNotes, setVoiceNotes] = useState([
    {
      id: "vn_1",
      author: "Tanvir (CSE)",
      title: "Memories of the last play night at Muktamancha",
      duration: "0:24",
      timeAgo: "2 hours ago",
      likes: 19,
      color: "bg-amber-100/70 border-amber-300",
    },
    {
      id: "vn_2",
      author: "Moushumi (English)",
      title: "I'll miss Bottola khichuri and our hangout crew",
      duration: "0:18",
      timeAgo: "5 hours ago",
      likes: 24,
      color: "bg-rose-100/70 border-rose-300",
    },
    {
      id: "vn_3",
      author: "Farhan (IBA)",
      title: "Sing-alongs on the last Transport bus!",
      duration: "0:30",
      timeAgo: "1 day ago",
      likes: 31,
      color: "bg-sky-100/70 border-sky-300",
    },
  ]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerIntervalRef = useRef<any>(null);

  // Load saved state from LocalStorage on mount
  useEffect(() => {
    try {
      const savedVortas = localStorage.getItem("ju52_checked_vortas");
      if (savedVortas) setCheckedVortas(JSON.parse(savedVortas));

      const savedBuckets = localStorage.getItem("ju52_user_buckets");
      if (savedBuckets) setUserCheckedBuckets(JSON.parse(savedBuckets));

      const savedFoodVotes = localStorage.getItem("ju52_food_votes");
      if (savedFoodVotes) setFoodVoted(JSON.parse(savedFoodVotes));

      const savedNomineeVotes = localStorage.getItem("ju52_nominee_votes");
      if (savedNomineeVotes) setVotedNominees(JSON.parse(savedNomineeVotes));
    } catch (e) {
      console.warn("Storage sync error:", e);
    }
  }, []);

  // Web Audio Synthesizer for Authentic JU Soundscapes
  const playSynthesizedSound = (type: string) => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      if (type === "bell") {
        [0, 0.14].forEach((delay) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(2450, ctx.currentTime + delay);
          gain.gain.setValueAtTime(0.35, ctx.currentTime + delay);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + delay);
          osc.stop(ctx.currentTime + delay + 0.4);
        });
      } else if (type === "chirp") {
        [0, 0.1, 0.22, 0.35].forEach((delay, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          const baseFreq = 2600 + (idx % 2) * 400;
          osc.frequency.setValueAtTime(baseFreq, ctx.currentTime + delay);
          osc.frequency.exponentialRampToValueAtTime(baseFreq + 900, ctx.currentTime + delay + 0.08);
          gain.gain.setValueAtTime(0.25, ctx.currentTime + delay);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.08);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + delay);
          osc.stop(ctx.currentTime + delay + 0.09);
        });
      } else if (type === "guitar") {
        const chord = [164.81, 196.0, 246.94, 329.63];
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.04);
          gain.gain.setValueAtTime(0.3, ctx.currentTime + idx * 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.04 + 2.0);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.04);
          osc.stop(ctx.currentTime + idx * 0.04 + 2.1);
        });
      } else if (type === "drum") {
        [0, 0.22, 0.44].forEach((delay) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(150, ctx.currentTime + delay);
          osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + delay + 0.28);
          gain.gain.setValueAtTime(0.45, ctx.currentTime + delay);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.3);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + delay);
          osc.stop(ctx.currentTime + delay + 0.32);
        });
      }
    } catch (e) {
      console.warn("Audio synth error:", e);
    }
  };

  const handlePlaySoundscape = (id: string, type: string) => {
    setPlayingTrackId(id);
    playSynthesizedSound(type);
    setTimeout(() => {
      setPlayingTrackId(null);
    }, 1800);
  };

  // ========================================================
  // VOICE RECORDING
  // ========================================================
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const audioUrl = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(audioUrl);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 45) {
            stopRecording();
            return 45;
          }
          return prev + 1;
        });
      }, 1000);

      toast({
        title: "Cassette recording started 🎙️",
        description: "You can record a voice note up to 45 seconds long.",
      });
    } catch (err) {
      console.error("Mic error:", err);
      toast({
        title: "Could not access microphone",
        description: "Please allow microphone permission in your browser.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
      clearInterval(timerIntervalRef.current);
    }
  };

  const handleSaveVoiceNote = () => {
    if (!audioNoteAuthor.trim() || !audioNoteTitle.trim()) {
      toast({
        title: "Incomplete info",
        description: "Please enter your name and a title for your voice note.",
        variant: "destructive",
      });
      return;
    }

    const newNote = {
      id: `vn_${Date.now()}`,
      author: audioNoteAuthor.trim(),
      title: audioNoteTitle.trim(),
      duration: `0:${recordingSeconds < 10 ? "0" + recordingSeconds : recordingSeconds}`,
      timeAgo: "Just now",
      likes: 1,
      color: "bg-emerald-100/70 border-emerald-300",
    };

    setVoiceNotes([newNote, ...voiceNotes]);
    setRecordedAudioUrl(null);
    setAudioNoteTitle("");
    setRecordingSeconds(0);

    confetti({ particleCount: 60, spread: 60 });
    toast({
      title: "Saved to cassette tape! 📼",
      description: "Your voice is now preserved in our golden campus memories.",
    });
  };

  // ========================================================
  // BOTTOLA HANDLERS
  // ========================================================
  const handleVoteFood = (id: string) => {
    if (foodVoted[id]) return;
    setFoodItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, votes: item.votes + 1 } : item))
    );
    const updated = { ...foodVoted, [id]: true };
    setFoodVoted(updated);
    localStorage.setItem("ju52_food_votes", JSON.stringify(updated));
    confetti({ particleCount: 30, spread: 40 });
    toast({ title: "Vote cast for Bottola favorite! 🍽️" });
  };

  const toggleVorta = (vortaName: string) => {
    let next: string[];
    const isAdding = !checkedVortas.includes(vortaName);
    if (isAdding) {
      next = [...checkedVortas, vortaName];
      confetti({ particleCount: 35, spread: 45 });
    } else {
      next = checkedVortas.filter((v) => v !== vortaName);
    }
    setCheckedVortas(next);
    localStorage.setItem("ju52_checked_vortas", JSON.stringify(next));
  };

  // Dynamic Vorta Rank & Title based on user selection
  const vortaCount = checkedVortas.length;
  let vortaTitle = "Bottola First-Timer 🌿";
  let certificateRank = "Foodie Apprentice";
  if (vortaCount >= 10) {
    vortaTitle = "Supreme Bottola Foodie Emperor 👑";
    certificateRank = "Grandmaster Foodie";
  } else if (vortaCount >= 7) {
    vortaTitle = "Vorta Specialist Campusian 🎖️";
    certificateRank = "Senior Foodie";
  } else if (vortaCount >= 4) {
    vortaTitle = "Regular Bottola Foodie 😋";
    certificateRank = "Bottola Regular";
  }

  // ========================================================
  // BUCKET LIST HANDLERS
  // ========================================================
  const toggleBucketItem = (id: string) => {
    const isDone = !userCheckedBuckets[id];
    setUserCheckedBuckets((prev) => {
      const next = { ...prev, [id]: isDone };
      localStorage.setItem("ju52_user_buckets", JSON.stringify(next));
      return next;
    });

    setBucketItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, doneCount: item.doneCount + (isDone ? 1 : -1) }
          : item
      )
    );

    if (isDone) {
      confetti({ particleCount: 50, spread: 60 });
      toast({ title: "Bucket list memory checked off! 📌✨" });
    }
  };

  const handleAddCustomBucket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBucketText.trim()) return;

    const newItem = {
      id: `bk_user_${Date.now()}`,
      text: newBucketText.trim(),
      doneCount: 1,
      category: "Community Note",
      color: "bg-[#fff2d6] text-amber-950 border-amber-300",
      pinColor: "bg-red-500",
      tapeColor: "#f59e0b",
    };

    setBucketItems([newItem, ...bucketItems]);
    setUserCheckedBuckets((prev) => ({ ...prev, [newItem.id]: true }));
    setNewBucketText("");
    confetti({ particleCount: 70, spread: 60 });
    toast({ title: "New bucket note pinned to the board! 📝" });
  };

  // ========================================================
  // YEARBOOK HANDLERS
  // ========================================================
  const handleVoteNominee = (catId: string, nomId: string) => {
    const voteKey = `${catId}_${nomId}`;
    if (votedNominees[voteKey]) return;

    setYearbook((prev) =>
      prev.map((cat) => {
        if (cat.id !== catId) return cat;
        return {
          ...cat,
          nominees: cat.nominees.map((nom) =>
            nom.id === nomId ? { ...nom, votes: nom.votes + 1 } : nom
          ),
        };
      })
    );

    const updated = { ...votedNominees, [voteKey]: true };
    setVotedNominees(updated);
    localStorage.setItem("ju52_nominee_votes", JSON.stringify(updated));
    confetti({ particleCount: 40, spread: 50 });
    toast({ title: "Vote cast for this legend! 🏆" });
  };

  const handleNominateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomineeName.trim() || !selectedCatId) return;

    const newNominee: Nominee = {
      id: `nom_${Date.now()}`,
      name: nomineeName.trim(),
      dept: nomineeDept.trim() || "52nd Batch",
      votes: 1,
    };

    setYearbook((prev) =>
      prev.map((cat) =>
        cat.id === selectedCatId
          ? { ...cat, nominees: [...cat.nominees, newNominee] }
          : cat
      )
    );

    setNomineeName("");
    setNomineeDept("");
    setNominateModalOpen(false);
    confetti({ particleCount: 60, spread: 60 });
    toast({ title: "Friend nominated to the Polaroid Wall! 📸" });
  };

  const completedBucketCount = Object.values(userCheckedBuckets).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#121318] text-[#2c241e] dark:text-[#f0eae1] pb-32 pt-2 sm:pt-4 transition-colors select-none font-body relative overflow-x-hidden">
      
      {/* AUTHENTIC BENGALI TERRACOTTA ALPONA BORDERS ON SIDES (MATCHING USER SCREENSHOT) */}
      <TerracottaSideBorder side="left" />
      <TerracottaSideBorder side="right" />

      {/* DISCREET BACK TO HOME BUTTON */}
      <div className="absolute top-2.5 left-4 sm:left-7 z-30">
        <Link
          to="/"
          className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#EDE3D5]/90 dark:bg-stone-800/90 text-stone-700 dark:text-stone-300 text-xs font-bold shadow-xs border border-[#DFD3C1] dark:border-stone-700 hover:text-[#701222] hover:bg-white transition-all cursor-pointer"
          title="Back to Home"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-display">Home</span>
        </Link>
      </div>

      {/* ===== 1. TOP TAB SWITCHER (4-COLUMN EQUAL GRID, 100% FITTED ON MOBILE, NO HORIZONTAL SCROLL) ===== */}
      <div className="container max-w-sm sm:max-w-md mx-auto px-4 mb-4 sm:mb-6 relative z-20">
        <div className="grid grid-cols-4 bg-[#EDE3D5] dark:bg-stone-800/95 p-1 rounded-2xl shadow-xs border border-[#DFD3C1] dark:border-stone-700 gap-1">
          {[
            { id: "bottola", label: "Bottola", icon: Utensils },
            { id: "audio", label: "Cassette", icon: Disc },
            { id: "bucket", label: "Bucket", icon: Pin },
            { id: "yearbook", label: "Yearbook", icon: Trophy },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-1.5 sm:py-2 px-1 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer text-center ${
                  isActive
                    ? "bg-[#701222] text-white shadow-xs ring-1 ring-amber-400/40"
                    : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-black/5"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-amber-300" : "text-stone-500"}`} />
                <span className="font-display leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ===== MAIN CONTENT CONTAINER ===== */}
      <div className="container max-w-lg mx-auto px-5 sm:px-6 relative z-20">
        
        {/* ========================================================
            TAB 1: BOTTOLA VORTA & HERITAGE (EXACT REPLICA OF USER SCREENSHOT)
           ======================================================== */}
        {activeTab === "bottola" && (
          <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
            
            {/* 1.1 TOP SECTION (CLEAN, ELEGANT & PERFECTLY BALANCED) */}
            <div className="text-center pt-2 sm:pt-4 relative">
              
              {/* Corner Traditional Diamond Motif */}
              <div className="absolute top-2 right-1 sm:right-2 opacity-30 text-amber-700 pointer-events-none select-none text-xs sm:text-sm">
                ❖
              </div>

              {/* Curved Maroon Tag */}
              <div className="inline-flex items-center justify-center px-4 sm:px-5 py-1.5 rounded-full bg-[#701222] text-white text-xs sm:text-sm font-bold shadow-xs tracking-wide border border-amber-400/30">
                <span>Jahangirnagar University • Bottola Heritage</span>
              </div>

              {/* Main Heading */}
              <h1 className="text-2xl sm:text-3xl font-black font-serif text-[#701222] dark:text-[#f87171] flex items-center justify-center gap-2 mt-3 tracking-tight">
                <span>{vortaTitle}</span>
              </h1>

              {/* Subtitle - Clean, Natural, Perfectly Balanced */}
              <p className="text-xs sm:text-sm font-medium text-stone-600 dark:text-stone-300 mt-1.5 max-w-sm mx-auto leading-relaxed">
                You&apos;ve tried <strong className="text-stone-900 dark:text-stone-100 font-bold font-mono">{vortaCount}</strong> out of <span className="font-mono">12</span> classic dishes
              </p>

              {/* Glowing Concentric Circular Badge with Central Mandala Watermark */}
              <div className="relative my-7 sm:my-8 flex items-center justify-center">
                {/* Radial Mandala Ornament behind badge */}
                <CenterMandalaPattern />

                {/* Outer Golden Glow */}
                <div className="absolute w-32 h-32 rounded-full bg-amber-400/25 blur-xl pointer-events-none z-10" />

                {/* Golden Gradient Ring */}
                <div className="relative z-10 w-28 h-28 sm:w-30 sm:h-30 rounded-full p-1 bg-gradient-to-tr from-[#D9822B] via-[#F6D06F] to-[#C06D1E] shadow-[0_4px_20px_rgba(217,130,43,0.3)] flex items-center justify-center">
                  
                  {/* Deep Maroon Circle */}
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-[#7D1526] via-[#610E1D] to-[#3B0711] flex flex-col items-center justify-center text-white border border-amber-300/30 shadow-inner px-2 py-1">
                    <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white leading-none">
                      {vortaCount}/12
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-bold text-amber-200 mt-1 uppercase tracking-wider text-center">
                      Tested
                    </span>
                  </div>
                </div>
              </div>

              {/* Dotted Divider Line (Matching User Screenshot) */}
              <div className="w-full border-b border-dotted border-[#D5C7B8] dark:border-stone-700 my-4" />

              {/* Subheader Tan Bar with Score Pill */}
              <div className="rounded-xl sm:rounded-2xl bg-[#E8DFD3] dark:bg-stone-800/80 px-4 sm:px-5 py-2.5 flex items-center justify-between shadow-xs mb-4">
                <span className="text-xs sm:text-sm font-bold text-[#3B2C22] dark:text-stone-200 font-display">
                  Vorta Menu (click to stamp &ldquo;Tested&rdquo;):
                </span>
                <span className="bg-[#EA6825] text-white text-xs font-mono font-black px-3.5 py-1 rounded-full shadow-xs tracking-wide shrink-0">
                  Score: {Math.round((vortaCount / 12) * 100)}%
                </span>
              </div>
            </div>

            {/* 1.2 2-COLUMN VORTA GRID (EXACT REPLICA OF USER IMAGE) */}
            <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
              {VORTA_LIST.map((vorta) => {
                const isChecked = checkedVortas.includes(vorta.name);
                const IconComponent = vorta.icon;
                return (
                  <button
                    key={vorta.name}
                    type="button"
                    onClick={() => toggleVorta(vorta.name)}
                    className={`relative p-3.5 sm:p-4 rounded-2xl border transition-all text-left flex flex-col justify-between min-h-[114px] sm:min-h-[124px] cursor-pointer shadow-[0_4px_14px_rgba(0,0,0,0.05),0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-md ${
                      isChecked
                        ? "bg-[#FFFDFB] dark:bg-[#1f1d1b] border-red-500/60 scale-[1.01]"
                        : "bg-white dark:bg-[#1a1b22] border-stone-100 dark:border-stone-800 hover:border-amber-300"
                    }`}
                  >
                    {/* Top Row: Food Icon & Circular Check Indicator */}
                    <div className="flex items-start justify-between w-full">
                      <div className="flex items-center justify-center">
                        <IconComponent />
                      </div>

                      {/* Clean Circular Checkbox Indicator */}
                      <div
                        className={`w-6.5 h-6.5 rounded-full border-2 transition-all flex items-center justify-center shrink-0 ${
                          isChecked
                            ? "border-[#701222] bg-[#701222] text-white shadow-xs"
                            : "border-stone-300 dark:border-stone-600 bg-transparent"
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>

                    {/* Bottom Row: Food Name */}
                    <div className="mt-2.5">
                      <span className="text-xs sm:text-sm font-bold text-[#42141F] dark:text-stone-100 font-display block leading-tight">
                        {vorta.name}
                      </span>
                    </div>

                    {/* Distressed Red Rubber Stamp Overlay when Checked */}
                    {isChecked && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none rounded-2xl bg-red-600/[0.03]">
                        <div className="border-2 border-red-600 text-red-600 dark:text-red-500 font-black text-[11px] sm:text-xs px-2.5 py-0.5 rounded tracking-widest uppercase transform -rotate-12 shadow-xs bg-white/95 dark:bg-stone-900/95 animate-in zoom-in-90 duration-150">
                          TESTED! ✓
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 1.3 BOTTOLA ICONIC MEALS (POLAROIDS SECTION UNDERNEATH) */}
            <div className="mt-12 pt-8 border-t border-dashed border-stone-300 dark:border-stone-800">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-lg sm:text-xl font-black font-display text-stone-900 dark:text-stone-100 flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-500" />
                    <span>Bottola Signature Meals &amp; Hangouts</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Vote for your favorite JU eats to crown the batch&apos;s top flavor
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {foodItems.map((item) => (
                  <div
                    key={item.id}
                    className="relative bg-white dark:bg-[#1a1c22] p-4 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-800 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-4xl">{item.icon}</span>
                      <div>
                        <h4 className="text-sm font-bold font-display text-stone-900 dark:text-stone-100">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-stone-500 line-clamp-1">{item.desc}</p>
                        <span className="text-[10px] font-bold text-rose-600 flex items-center gap-1 mt-1 font-display">
                          <Heart className="w-3 h-3 fill-rose-500" />
                          <span className="font-mono">{item.votes}</span> votes
                        </span>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant={foodVoted[item.id] ? "secondary" : "default"}
                      onClick={() => handleVoteFood(item.id)}
                      disabled={foodVoted[item.id]}
                      className={`h-8 text-xs font-bold rounded-xl shrink-0 ${
                        foodVoted[item.id]
                          ? "bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400"
                          : "bg-[#8B1538] hover:bg-[#68001a] text-white"
                      }`}
                    >
                      {foodVoted[item.id] ? "Voted ✓" : "Vote"}
                    </Button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ========================================================
            TAB 2: RETRO AUDIO CASSETTE & CAMPUS SOUNDSCAPES
           ======================================================== */}
        {activeTab === "audio" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            <div className="relative rounded-3xl bg-gradient-to-b from-[#2a2b33] via-[#1e1f26] to-[#121318] border-4 border-amber-600/50 p-6 sm:p-8 text-white shadow-xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500 animate-pulse shadow-sm shadow-rose-500" />
                  <span className="text-xs font-mono font-bold tracking-widest text-amber-400 uppercase">
                    JU-52 STEREO CASSETTE RECORDER
                  </span>
                </div>
                <span className="text-xs font-bold text-amber-300 bg-black/40 px-2 py-0.5 rounded border border-white/10">60 MIN</span>
              </div>

              {/* Cassette Tape Shell */}
              <div className="relative max-w-md mx-auto bg-[#323440] rounded-2xl border-2 border-stone-500/40 p-4 shadow-xl flex flex-col justify-between mb-6">
                <div className="bg-[#fbf7eb] text-stone-900 rounded-xl p-3 shadow-md text-center border-t-4 border-amber-500 mb-4">
                  <div className="text-[9px] font-mono font-bold text-stone-500 uppercase tracking-widest">
                    JAHANGIRNAGAR UNIVERSITY 52ND BATCH RECORDING
                  </div>
                  <div className="text-base font-black font-serif text-[#800020] tracking-wide mt-0.5">
                    &ldquo;Echoes of Muktamancha &amp; the Lake • Side A&rdquo;
                  </div>
                </div>

                <div className="relative flex items-center justify-around bg-[#101116] rounded-xl py-3 px-6 border border-white/10 shadow-inner">
                  <div className={`w-12 h-12 rounded-full border-4 border-amber-400/90 bg-[#1f2129] flex items-center justify-center shadow-lg ${playingTrackId ? "animate-spin [animation-duration:1.5s]" : ""}`}>
                    <div className="w-4 h-4 rounded-full bg-stone-300/40 border border-stone-400" />
                  </div>
                  <div className="h-2 w-32 bg-amber-950/80 rounded-full overflow-hidden border border-amber-500/30 p-0.5 mx-3">
                    <div className="h-full bg-amber-400 rounded-full w-2/3" />
                  </div>
                  <div className={`w-12 h-12 rounded-full border-4 border-amber-400/90 bg-[#1f2129] flex items-center justify-center shadow-lg ${playingTrackId ? "animate-spin [animation-duration:1.5s]" : ""}`}>
                    <div className="w-4 h-4 rounded-full bg-stone-300/40 border border-stone-400" />
                  </div>
                </div>
              </div>

              {/* Soundscape Track Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SOUNDSCAPES.map((sound) => {
                  const isPlaying = playingTrackId === sound.id;
                  return (
                    <button
                      key={sound.id}
                      type="button"
                      onClick={() => handlePlaySoundscape(sound.id, sound.type)}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all text-left cursor-pointer ${
                        isPlaying
                          ? "bg-amber-400/20 border-amber-400 text-white shadow-xl ring-2 ring-amber-400/40 scale-102"
                          : "bg-white/5 border-white/10 text-white/80 hover:bg-white/10"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-black/50 border border-white/10 flex items-center justify-center text-xl shrink-0">
                        {isPlaying ? <Volume2 className="w-5 h-5 text-amber-300 animate-bounce" /> : sound.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono text-amber-400 font-bold">{sound.track}</div>
                        <div className="text-xs font-bold truncate mt-0.5 font-display">{sound.name}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Voice Recorder & Feed */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-[#1a1c22] border border-stone-200 dark:border-stone-800 rounded-3xl p-5 shadow-sm">
                <h3 className="text-sm font-bold font-display flex items-center gap-2 mb-2">
                  <Mic className="w-4 h-4 text-primary" />
                  <span>Record a Voice Note</span>
                </h3>
                <div className="flex flex-col items-center justify-center py-6 bg-stone-50 dark:bg-stone-900 rounded-2xl border-2 border-dashed border-stone-200 dark:border-stone-700 mb-3">
                  <button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer ${
                      isRecording ? "bg-rose-600 text-white" : "bg-[#8B1538] text-white"
                    }`}
                  >
                    {isRecording ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                  </button>
                  <span className="text-sm font-bold font-mono text-foreground mt-2">
                    0:{recordingSeconds < 10 ? `0${recordingSeconds}` : recordingSeconds} / 0:45
                  </span>
                </div>

                {recordedAudioUrl && (
                  <div className="space-y-2.5">
                    <audio src={recordedAudioUrl} controls className="w-full h-8" />
                    <Input
                      placeholder="Name & Department *"
                      value={audioNoteAuthor}
                      onChange={(e) => setAudioNoteAuthor(e.target.value)}
                      className="h-8 text-xs rounded-xl"
                    />
                    <Input
                      placeholder="Voice note title *"
                      value={audioNoteTitle}
                      onChange={(e) => setAudioNoteTitle(e.target.value)}
                      className="h-8 text-xs rounded-xl"
                    />
                    <Button onClick={handleSaveVoiceNote} className="w-full h-8 text-xs font-bold bg-[#8B1538] text-white">
                      Save Note
                    </Button>
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-[#1a1c22] border border-stone-200 dark:border-stone-800 rounded-3xl p-5 shadow-sm">
                <h3 className="text-sm font-bold font-display flex items-center gap-2 mb-3">
                  <Music className="w-4 h-4 text-primary" />
                  <span>Friends&apos; Cassette Tapes</span>
                </h3>
                <div className="space-y-2.5">
                  {voiceNotes.map((note) => (
                    <div key={note.id} className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold font-display">{note.title}</div>
                        <div className="text-[10px] text-muted-foreground">{note.author} • {note.timeAgo}</div>
                      </div>
                      <span className="text-[10px] font-mono font-bold bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded">
                        {note.duration}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================
            TAB 3: BATCH BUCKET LIST & CORKBOARD NOTES
           ======================================================== */}
        {activeTab === "bucket" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            
            <div className="rounded-2xl bg-[#EDE4D8] dark:bg-stone-800/80 p-4 sm:p-5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300">
                  700-Acre Bucket Diary
                </span>
                <h3 className="text-base sm:text-lg font-black font-serif text-stone-900 dark:text-stone-100">
                  Things to do at least once before leaving campus!
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                  Completed: <strong className="text-foreground font-mono">{completedBucketCount}</strong> / <span className="font-mono">{bucketItems.length}</span>
                </p>
              </div>

              <div className="text-right">
                <span className="text-3xl font-black text-[#8B1538] dark:text-amber-400 font-mono">
                  {Math.round((completedBucketCount / Math.max(1, bucketItems.length)) * 100)}%
                </span>
              </div>
            </div>

            <form onSubmit={handleAddCustomBucket} className="flex gap-2 bg-white dark:bg-stone-800 p-2 rounded-xl border border-stone-200 dark:border-stone-700">
              <Input
                placeholder="Add a new bucket list memory..."
                value={newBucketText}
                onChange={(e) => setNewBucketText(e.target.value)}
                className="h-9 text-xs border-0 focus-visible:ring-0 shadow-none"
              />
              <Button type="submit" size="sm" className="h-8 font-bold text-xs rounded-lg bg-[#8B1538] text-white">
                Add
              </Button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {bucketItems.map((item) => {
                const isDone = !!userCheckedBuckets[item.id];
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleBucketItem(item.id)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${item.color} ${
                      isDone ? "opacity-80" : "hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 shrink-0">
                        {isDone ? (
                          <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">✓</div>
                        ) : (
                          <Circle className="w-4 h-4 text-stone-400" />
                        )}
                      </div>
                      <div>
                        <div className={`text-xs font-bold font-display ${isDone ? "line-through text-stone-500" : "text-stone-900"}`}>
                          {item.text}
                        </div>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/10 text-stone-700 mt-1 inline-block">
                          {item.category}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-stone-500 shrink-0">
                      {item.doneCount}
                    </span>
                  </div>
                );
              })}
            </div>

          </div>
        )}

        {/* ========================================================
            TAB 4: YEARBOOK HALL OF FAME
           ======================================================== */}
        {activeTab === "yearbook" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold font-display flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  <span>Batch Yearbook &amp; Hall of Fame</span>
                </h3>
                <p className="text-xs text-muted-foreground">Vote for your friends in fun campus titles</p>
              </div>

              <Button
                size="sm"
                onClick={() => {
                  setSelectedCatId(yearbook[0]?.id || "");
                  setNominateModalOpen(true);
                }}
                className="text-xs font-bold rounded-xl bg-[#8B1538] text-white"
              >
                + Nominate Friend
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {yearbook.map((cat) => (
                <div key={cat.id} className="bg-white dark:bg-[#1a1c22] border border-stone-200 dark:border-stone-800 p-4 rounded-2xl shadow-xs">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-2xl">{cat.emoji}</span>
                    <h4 className="text-sm font-bold font-display">{cat.title}</h4>
                  </div>
                  <p className="text-[11px] text-muted-foreground mb-3">{cat.description}</p>

                  <div className="space-y-1.5">
                    {cat.nominees.map((nom, idx) => {
                      const voteKey = `${cat.id}_${nom.id}`;
                      const isVoted = !!votedNominees[voteKey];
                      return (
                        <div key={nom.id} className="p-2 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800 flex items-center justify-between">
                          <div className="truncate">
                            <span className="text-xs font-bold text-foreground font-display">{nom.name}</span>
                            <span className="text-[9px] text-muted-foreground ml-1.5">({nom.dept})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleVoteNominee(cat.id, nom.id)}
                            disabled={isVoted}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 ${
                              isVoted ? "bg-rose-600 text-white" : "bg-white border text-stone-700"
                            }`}
                          >
                            <Heart className="w-3 h-3 fill-current" />
                            <span>{nom.votes}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

      </div>

      {/* Nominate Friend Modal */}
      {nominateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-card border border-border p-6 rounded-3xl shadow-2xl">
            <h3 className="text-base font-bold font-display mb-1 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <span>Nominate a Friend to the Yearbook</span>
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Enter your friend&apos;s name and department to add them to the ballot
            </p>

            <form onSubmit={handleNominateSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-bold block mb-1">Title Category</label>
                <select
                  value={selectedCatId}
                  onChange={(e) => setSelectedCatId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-semibold"
                >
                  {yearbook.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.emoji} {cat.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">Friend&apos;s Full Name or Nickname *</label>
                <Input
                  value={nomineeName}
                  onChange={(e) => setNomineeName(e.target.value)}
                  placeholder="e.g. Sakib Hasan"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">Department</label>
                <Input
                  value={nomineeDept}
                  onChange={(e) => setNomineeDept(e.target.value)}
                  placeholder="e.g. Computer Science & Engineering"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setNominateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="bg-[#8B1538] text-white font-bold hover:bg-[#68001a]">
                  Nominate
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
