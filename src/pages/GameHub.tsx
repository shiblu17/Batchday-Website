import { useState, useEffect, useRef } from "react";
import { motion, useMotionValue, useTransform, useSpring, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Gamepad2, BrainCircuit, XSquare, Play, Dices, Flame, Sparkles, Trophy, Medal, Star, Loader2, Activity, Layers, Zap, Orbit, Music, Target, Apple, LayoutGrid, Navigation } from "lucide-react";
import Sponsors from "@/components/Sponsors";
import GameStore from '@/components/GameStore';

// Web Audio API Sound Utility
const playHoverSound = () => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

const playClickSound = () => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

const playRetroSound = () => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const audioCtx = new AudioContext();
    
    // Play a sequence of retro notes
    [440, 554, 659, 880].forEach((freq, i) => {
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime + (i * 0.1));
      
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime + (i * 0.1));
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (i * 0.1) + 0.1);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start(audioCtx.currentTime + (i * 0.1));
      oscillator.stop(audioCtx.currentTime + (i * 0.1) + 0.1);
    });
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

// Floating Particles Background
const FloatingParticles = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className={`absolute rounded-full blur-sm ${i % 2 === 0 ? "bg-primary/15" : "bg-accent/15"}`}
          initial={{
            x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1000),
            y: Math.random() * (typeof window !== 'undefined' ? window.innerHeight : 1000),
            scale: Math.random() * 0.5 + 0.5,
          }}
          animate={{
            y: [null, Math.random() * -200 - 100],
            x: [null, Math.random() * 200 - 100],
            opacity: [0.65, 0],
          }}
          transition={{
            duration: Math.random() * 5 + 5,
            repeat: Infinity,
            ease: "linear",
          }}
          style={{
            width: Math.random() * 28 + 10,
            height: Math.random() * 28 + 10,
          }}
        />
      ))}
    </div>
  );
};

type GameCategory = "All" | "Arcade" | "Board & Card" | "JU Special";

const GAME_CATEGORIES: { id: GameCategory; label: string }[] = [
  { id: "All", label: "All" },
  { id: "Arcade", label: "Arcade" },
  { id: "Board & Card", label: "Board & Card" },
  { id: "JU Special", label: "JU Special" },
];

interface GameItem {
  path: string;
  title: string;
  description: string;
  icon: any;
  color: string;
  gradient: string;
  categories: Exclude<GameCategory, "All">[];
  coverImage?: string;
  badge?: string;
  badgeIcon?: any;
  badgeColor?: string;
}

const games: GameItem[] = [
  {
    path: "/game/knife-hit",
    title: "Knife Hit",
    description: "Nail the spinning log and slice apples for bonus points!",
    icon: Target,
    color: "bg-rose-100 text-rose-600 dark:bg-rose-950/80 dark:text-rose-300",
    gradient: "from-rose-500 to-red-600",
    categories: ["Arcade"],
    badge: "NEW",
    badgeIcon: Sparkles,
    badgeColor: "bg-rose-500/95 text-white",
  },
  {
    path: "/game/fruit-ninja",
    title: "Fruit Ninja",
    description: "Swipe to slice flying fruit and dodge the bombs!",
    icon: Apple,
    color: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-300",
    gradient: "from-lime-500 to-green-600",
    categories: ["Arcade"],
    badge: "HOT",
    badgeIcon: Flame,
    badgeColor: "bg-orange-500/95 text-white",
  },
  {
    path: "/game/helix-jump",
    title: "Helix Jump",
    description: "Drop through the gaps of the spinning helix tower!",
    icon: Orbit,
    color: "bg-purple-100 text-purple-600 dark:bg-purple-950/80 dark:text-purple-300",
    gradient: "from-purple-600 to-indigo-700",
    categories: ["Arcade"],
    badge: "NEW",
    badgeIcon: Sparkles,
    badgeColor: "bg-purple-500/95 text-white",
  },
  {
    path: "/game/block-blast",
    title: "Block Blast",
    description: "Fit blocks on the 8x8 neon grid and trigger combo blasts!",
    icon: LayoutGrid,
    color: "bg-amber-100 text-amber-600 dark:bg-amber-950/80 dark:text-amber-300",
    gradient: "from-amber-500 to-yellow-600",
    categories: ["Arcade"],
    badge: "HOT",
    badgeIcon: Flame,
    badgeColor: "bg-amber-500/95 text-white",
  },
  {
    path: "/game/zigzag",
    title: "ZigZag 3D",
    description: "Stay balanced along the winding path and collect crystals!",
    icon: Navigation,
    color: "bg-teal-100 text-teal-600 dark:bg-teal-950/80 dark:text-teal-300",
    gradient: "from-teal-500 to-emerald-700",
    categories: ["Arcade"],
    badge: "NEW",
    badgeIcon: Sparkles,
    badgeColor: "bg-teal-500/95 text-white",
  },
  {
    path: "/game/stack",
    title: "Stack 3D",
    description: "Classic 3D stack arcade action! Slice blocks with perfect timing to build a sky-high tower!",
    icon: Layers,
    color: "bg-blue-100 text-blue-600 dark:bg-blue-950/80 dark:text-blue-300",
    gradient: "from-blue-600 to-indigo-700",
    categories: ["Arcade"],
    badge: "3D TOP",
    badgeIcon: Flame,
    badgeColor: "bg-amber-500/95 text-white",
  },
  {
    path: "/game/snake",
    title: "Neon Snake",
    description: "Fast-paced cyberpunk snake action on a glowing neon grid!",
    icon: Zap,
    color: "bg-cyan-100 text-cyan-600 dark:bg-cyan-950/80 dark:text-cyan-300",
    gradient: "from-cyan-500 to-teal-600",
    categories: ["Arcade"],
    badge: "HOT",
    badgeIcon: Flame,
    badgeColor: "bg-cyan-500/95 text-white",
  },
  {
    path: "/game/color-switch",
    title: "Color Switch",
    description: "Match your ball color with the spinning rings to earn stars!",
    icon: Orbit,
    color: "bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/80 dark:text-fuchsia-300",
    gradient: "from-fuchsia-500 to-pink-600",
    categories: ["Arcade"],
  },
  {
    path: "/game/brick-breaker",
    title: "Brick Breaker",
    description: "Smash every brick with power-ups and bouncy balls!",
    icon: Sparkles,
    color: "bg-amber-100 text-amber-600 dark:bg-amber-950/80 dark:text-amber-300",
    gradient: "from-amber-500 to-orange-600",
    categories: ["Arcade"],
  },
  {
    path: "/game/piano-tiles",
    title: "Piano Tiles",
    description: "Tap the black tiles fast in rhythm with the music!",
    icon: Music,
    color: "bg-sky-100 text-sky-600 dark:bg-sky-950/80 dark:text-sky-300",
    gradient: "from-sky-500 to-indigo-600",
    categories: ["Arcade"],
    badge: "HOT",
    badgeIcon: Flame,
    badgeColor: "bg-red-500/95 text-white",
  },
  {
    path: "/game/flappy",
    title: "Flappy Student",
    description: "Dodge the campus buses and beat the obstacles!",
    icon: Gamepad2,
    color: "bg-sky-100 text-sky-600 dark:bg-sky-950/80 dark:text-sky-300",
    gradient: "from-sky-500 to-blue-600",
    categories: ["Arcade", "JU Special"],
    badge: "CLASSIC",
    badgeIcon: Flame,
    badgeColor: "bg-rose-500/95 text-white",
  },
  {
    path: "/game/29",
    title: "Twenty-Nine (29)",
    description: "The classic South Asian 29 card game!",
    icon: Flame,
    color: "bg-red-100 text-red-600 dark:bg-red-950/80 dark:text-red-300",
    gradient: "from-red-500 to-rose-700",
    categories: ["Board & Card"],
    badge: "BETA",
    badgeIcon: Gamepad2,
    badgeColor: "bg-neutral-900/95 text-amber-200 border border-amber-400/30",
  },
  {
    path: "/game/ludo",
    title: "JU Ludo King",
    description: "Play classic Ludo together!",
    icon: Dices,
    color: "bg-violet-100 text-violet-600 dark:bg-violet-950/80 dark:text-violet-300",
    gradient: "from-violet-500 to-purple-600",
    categories: ["Board & Card", "JU Special"],
  }
];

// Game Card Component with 3D Tilt
const GameCard = ({ game, index }: { game: GameItem; index: number }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 180, damping: 22 });
  const mouseYSpring = useSpring(y, { stiffness: 180, damping: 22 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["8deg", "-8deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-8deg", "8deg"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const BadgeIcon = game.badgeIcon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.16 } }}
      transition={{ delay: Math.min(index * 0.035, 0.28), type: "spring", stiffness: 180, damping: 20 }}
      style={{ rotateX, rotateY, perspective: 1000 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={playHoverSound}
      onClick={playClickSound}
      className="h-full z-10 relative"
    >
      <Link
        to={game.path}
        className="flex flex-col rounded-3xl overflow-hidden shadow-[0_8px_28px_-12px_hsl(var(--primary)/0.16)] border border-border/80 hover:border-accent/60 bg-card/90 backdrop-blur-md group relative h-full transition-all duration-300 hover:shadow-[0_18px_40px_-14px_hsl(var(--primary)/0.28)]"
      >
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-primary/[0.04] via-transparent to-accent/[0.07] pointer-events-none" />

        {game.badge && BadgeIcon && (
          <motion.div
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: Math.min(index * 0.04, 0.25) + 0.15 }}
            className={`absolute top-3.5 left-3.5 z-20 px-2.5 py-1 rounded-full font-mono text-[10px] font-semibold tracking-wider uppercase flex items-center gap-1 shadow-md backdrop-blur-sm ${game.badgeColor}`}
          >
            <BadgeIcon className="w-3 h-3" />
            {game.badge}
          </motion.div>
        )}

        <div className="h-40 bg-gradient-to-br from-[#2a0712] via-primary to-[#1d050c] border-b border-accent/25 relative overflow-hidden flex items-center justify-center">
          <div className={`absolute inset-0 bg-gradient-to-br ${game.gradient} opacity-40 group-hover:opacity-60 transition-opacity duration-500`} />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,hsl(var(--accent)/0.28),transparent_55%)] pointer-events-none" />

          {game.coverImage ? (
            <>
              <img
                src={game.coverImage}
                alt={game.title}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />
            </>
          ) : (
            <>
              <motion.div
                className="opacity-[0.12] absolute"
                animate={{ rotate: 360 }}
                transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
              >
                <game.icon className="w-56 h-56 text-amber-100" />
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.12, rotate: [0, -8, 8, 0] }}
                transition={{ type: "spring", stiffness: 300 }}
                className="z-10"
              >
                <game.icon className="w-16 h-16 text-amber-50 drop-shadow-[0_6px_18px_rgba(0,0,0,0.4)]" />
              </motion.div>
            </>
          )}
        </div>

        <div className="p-6 pt-10 relative flex flex-col flex-1">
          <div className={`absolute -top-8 right-6 w-16 h-16 rounded-2xl ${game.color} flex items-center justify-center shadow-lg border-4 border-card ring-1 ring-accent/20 group-hover:ring-accent/60 transform group-hover:-translate-y-1.5 transition-all duration-300`}>
            <motion.div
              animate={{ y: [0, -2.5, 0] }}
              transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
            >
              <game.icon className="w-7 h-7" />
            </motion.div>
          </div>

          <div className="mb-1.5 flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/80">
              {game.categories[0]}
            </span>
          </div>

          <h2 className="font-display text-xl font-bold tracking-tight mb-2 text-foreground group-hover:text-primary transition-colors">
            {game.title}
          </h2>
          <p className="text-sm text-muted-foreground mb-6 leading-relaxed flex-1">
            {game.description}
          </p>

          <div className="flex items-center justify-between pt-3.5 border-t border-border/60 mt-auto">
            <span className="text-sm font-semibold font-display bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
              Play Now
            </span>
            <motion.div
              animate={{ x: [0, 4, 0] }}
              transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
              className="w-7 h-7 rounded-full bg-primary/10 group-hover:bg-primary text-primary group-hover:text-primary-foreground flex items-center justify-center transition-colors duration-300"
            >
              <Play className="w-3.5 h-3.5 ml-0.5 fill-current" />
            </motion.div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default function GameHub() {
  const [mousePos, setMousePos] = useState({ x: -100, y: -100 });
  const [easterEggClicks, setEasterEggClicks] = useState(0);
  const [retroMode, setRetroMode] = useState(false);
  const [activeCategory, setActiveCategory] = useState<GameCategory>("All");
  const [globalScores, setGlobalScores] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredGames =
    activeCategory === "All"
      ? games
      : games.filter((g) => g.categories.includes(activeCategory));

  const getCategoryCount = (cat: GameCategory) =>
    cat === "All" ? games.length : games.filter((g) => g.categories.includes(cat)).length;

  useEffect(() => {
    const fetchGlobalLeaderboard = async () => {
      setLoadingLeaderboard(true);
      const gamesMap: Record<string, string> = {
        "knife_hit_v1": "Knife Hit",
        "fruit_ninja_v1": "Fruit Ninja",
        "helix_jump_v1": "Helix Jump",
        "block_blast_v1": "Block Blast",
        "zigzag_v1": "ZigZag 3D",
        "stack_v1": "Stack Tower",
        "snake_v1": "Neon Snake",
        "color_switch_v1": "Color Switch",
        "brick_breaker_v1": "Brick Breaker",
        "piano_tiles_v1": "Piano Tiles",
        "flappy_v3": "Flappy Student",
        "ludo": "JU Ludo King"
      };
      
      // Run all game leaderboard queries concurrently to prevent N+1 lag
      const scorePromises = Object.entries(gamesMap).map(async ([gameId, gameTitle]) => {
        try {
          const { data } = await supabase
            .from("game_scores")
            .select("nickname, score")
            .eq("game_name", gameId)
            .order("score", { ascending: false })
            .limit(1);

          if (data && data.length > 0) {
            return {
              name: data[0].nickname,
              game: gameTitle,
              score: data[0].score.toString(),
              gameId,
            };
          }
        } catch (e) {
          // Silent ignore individual game errors
        }
        return null;
      });

      const [scoresResults, recentRes] = await Promise.all([
        Promise.all(scorePromises),
        supabase
          .from("game_scores")
          .select("nickname, game_name, score")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      const validScores = scoresResults.filter((s): s is NonNullable<typeof s> => s !== null);
      setGlobalScores(validScores);

      if (recentRes.data) {
        setRecentActivity(
          recentRes.data.map((d) => ({
            ...d,
            gameTitle: gamesMap[d.game_name] || d.game_name,
          }))
        );
      }

      setLoadingLeaderboard(false);
    };

    fetchGlobalLeaderboard();
    const interval = setInterval(fetchGlobalLeaderboard, 45000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const isHoveringInteractive = target.closest('a') || target.closest('button');
      
      if (!isHoveringInteractive) {
        setMousePos({ x: e.clientX, y: e.clientY });
      } else {
        setMousePos({ x: -100, y: -100 }); 
      }
    };
    
    const isTouchDevice = (('ontouchstart' in window) || (navigator.maxTouchPoints > 0));
    
    if (!isTouchDevice) {
      window.addEventListener("mousemove", handleMouseMove);
    }
    
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const handleEasterEggClick = () => {
    const newCount = easterEggClicks + 1;
    setEasterEggClicks(newCount);
    
    if (newCount === 5) {
      setRetroMode(true);
      playRetroSound();
      // Optional: Reset after some time
      setTimeout(() => {
        setRetroMode(false);
        setEasterEggClicks(0);
      }, 10000);
    }
  };

  return (
    <div 
      ref={containerRef}
      className={`relative min-h-screen pt-12 pb-24 md:pb-12 px-4 overflow-hidden bg-background ${retroMode ? 'retro-scanlines' : ''}`}
      style={{ cursor: retroMode ? 'crosshair' : 'default' }} 
    >
      {!retroMode && <FloatingParticles />}

      <motion.div
        className="fixed top-0 left-0 w-8 h-8 pointer-events-none z-50 flex items-center justify-center mix-blend-difference hidden md:flex"
        animate={{
          x: mousePos.x - 16,
          y: mousePos.y - 16,
          opacity: mousePos.x > 0 ? 1 : 0
        }}
        transition={{ type: "tween", ease: "backOut", duration: 0.1 }}
      >
        <div className="relative w-full h-full">
          <div className="absolute top-1/2 left-0 w-full h-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
          <div className="absolute top-0 left-1/2 w-0.5 h-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
          <div className="absolute top-1/2 left-1/2 w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white" />
        </div>
      </motion.div>

      {/* Live Activity Ticker */}
      {recentActivity.length > 0 && (
        <div className="container max-w-5xl mx-auto mb-8 bg-card/75 backdrop-blur-md border border-accent/25 rounded-2xl p-3 flex items-center overflow-hidden relative shadow-[0_6px_20px_-10px_hsl(var(--primary)/0.18)]">
          <div className="flex-shrink-0 flex items-center gap-2 text-primary font-mono text-xs font-semibold uppercase tracking-wider z-10 bg-gradient-to-r from-card via-card to-transparent pr-5">
            <Activity className="w-4 h-4 text-accent animate-pulse" />
            Live Feed:
          </div>
          <div className="flex flex-1 overflow-hidden">
            <div className="flex whitespace-nowrap animate-marquee gap-8 items-center text-sm">
              {recentActivity.map((activity, idx) => (
                <span key={idx} className="flex items-center gap-1.5">
                  <span className="font-semibold text-foreground">{activity.nickname}</span>
                  <span className="text-muted-foreground text-xs">just scored</span>
                  <span className="font-semibold text-primary">{activity.gameTitle}</span>
                  <span className="text-muted-foreground text-xs">—</span>
                  <span className="font-mono font-bold tabular-nums text-accent-foreground bg-accent/25 border border-accent/35 px-1.5 py-0.5 rounded text-xs">{activity.score}</span>
                  <span className="text-muted-foreground text-xs">pts!</span>
                  <span className="text-accent/50 mx-2">•</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="container max-w-5xl mx-auto text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div 
            onClick={handleEasterEggClick}
            className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-[2rem] bg-gradient-to-br from-primary/15 via-card to-accent/15 shadow-[0_14px_34px_-12px_hsl(var(--primary)/0.3)] border border-accent/30 relative cursor-pointer"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={retroMode ? 'retro' : 'normal'}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1, rotate: retroMode ? 360 : [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: retroMode ? 1 : 4, ease: "linear" }}
              >
                <Gamepad2 className={`h-12 w-12 ${retroMode ? 'text-green-500' : 'text-primary'}`} />
              </motion.div>
            </AnimatePresence>
            
            <motion.div className={`absolute -top-2 -right-2 ${retroMode ? 'text-green-400' : 'text-accent'}`} animate={{ scale: [1, 1.2, 1], opacity: [0.55, 1, 0.55] }} transition={{ repeat: Infinity, duration: 2 }}>
               <Sparkles className="w-6 h-6" />
            </motion.div>

            {/* Click Counter indicator (subtle) */}
            {easterEggClicks > 0 && easterEggClicks < 5 && (
              <div className="absolute -bottom-2 -right-2 bg-primary text-primary-foreground font-mono tabular-nums text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold border border-accent/40 shadow-sm">
                {easterEggClicks}
              </div>
            )}
          </div>

          <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent font-semibold mb-3">
            JU 52nd Batch Day Arcade
          </p>
          
          <h1 className="font-serif text-5xl md:text-6xl font-bold mb-5 tracking-tight">
            <span className={`bg-clip-text text-transparent bg-gradient-to-r ${retroMode ? 'from-green-400 to-green-600' : 'from-primary via-[#9a1c3f] to-accent'}`}>
              {retroMode ? 'ARCADE MODE' : 'Game Zone'} 
            </span>
            {retroMode ? ' 🕹️' : ' 🎮'}
          </h1>
          <p className="text-muted-foreground text-base md:text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
            Take a break from registration! Play these special JU 52nd Batch Day games and set your high score.
          </p>

          <div className="-mx-4 sm:-mx-8 md:-mx-0 mb-14 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent blur-3xl -z-10" />
            <Sponsors type="game" />
          </div>
        </motion.div>

        {/* Category Filter Tabs */}
        <div className="flex justify-center mb-10">
          <div
            role="tablist"
            aria-label="Filter games by category"
            className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-full bg-card/85 backdrop-blur-md border border-border/80 shadow-[0_8px_28px_-14px_hsl(var(--primary)/0.22)]"
          >
            {GAME_CATEGORIES.map((category) => {
              const isActive = activeCategory === category.id;
              const count = getCategoryCount(category.id);

              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    playClickSound();
                    setActiveCategory(category.id);
                  }}
                  className={`relative px-4 sm:px-5 py-2 rounded-full text-sm font-display font-semibold transition-colors duration-200 flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                    isActive
                      ? "text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeGameCategoryPill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-primary via-primary to-[#5a0d22] shadow-[0_6px_18px_-6px_hsl(var(--primary)/0.65)] border border-accent/40"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{category.label}</span>
                  <span
                    className={`relative z-10 font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-full leading-none transition-colors ${
                      isActive
                        ? "bg-accent/25 text-amber-100 border border-accent/35"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <motion.div layout className="grid sm:grid-cols-2 md:grid-cols-3 gap-7 text-left pb-16">
          <AnimatePresence mode="popLayout">
            {filteredGames.map((game, i) => (
              <GameCard key={game.path} game={game} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>

        {/* Global Leaderboard Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto mt-8 bg-card/75 backdrop-blur-md border border-border/80 rounded-3xl p-6 md:p-8 shadow-[0_18px_48px_-20px_hsl(var(--primary)/0.25)] relative overflow-hidden text-left"
        >
          <div className="absolute top-0 right-0 w-72 h-72 bg-accent/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />
          
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-10 pb-6 border-b border-border/60 relative z-10">
            <h2 className="font-serif text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent drop-shadow-sm flex items-center gap-3">
              <Gamepad2 className="w-9 h-9 text-primary" />
              JU Game Zone
            </h2>
            <GameStore />
          </div>

          <div className="flex items-center gap-3.5 mb-7 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg border border-accent/40">
              <Trophy className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h2 className="text-2xl font-bold font-display tracking-tight">Global Leaderboard</h2>
              <p className="text-sm text-muted-foreground">Top player for every game</p>
            </div>
          </div>

          <div className="space-y-3 relative min-h-[150px] z-10">
            {loadingLeaderboard ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary/70" />
              </div>
            ) : globalScores.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground font-medium flex-col gap-2">
                <Trophy className="w-12 h-12 text-muted-foreground/30" />
                No one has played yet!
              </div>
            ) : (
              globalScores.map((player, idx) => (
                <div key={player.gameId} className="flex items-center justify-between p-4 rounded-2xl bg-background/85 border border-border/80 hover:border-accent/50 transition-all duration-200 group shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className={`w-9 h-9 flex items-center justify-center rounded-xl font-mono font-bold text-xs border
                      ${idx === 0 ? 'bg-accent/20 text-accent-foreground border-accent/50' : 
                        idx === 1 ? 'bg-muted text-foreground border-border' : 
                        idx === 2 ? 'bg-primary/15 text-primary border-primary/30' : 
                        'bg-primary/5 text-primary/80 border-primary/15'}`}
                    >
                      {idx < 3 ? <Medal className="w-4 h-4" /> : `#${idx + 1}`}
                    </div>
                    <div>
                      <h4 className="font-display font-bold text-foreground group-hover:text-primary transition-colors text-[15px]">{player.name}</h4>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{player.game}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-primary/5 border border-primary/15 px-3 py-1.5 rounded-full">
                    <Star className="w-3.5 h-3.5 text-accent fill-accent" />
                    <span className="font-mono font-bold tabular-nums text-base text-primary">{player.score}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
