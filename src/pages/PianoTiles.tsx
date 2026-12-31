import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import GameLeaderboard from "@/components/GameLeaderboard";
import GameLoginModal from "@/components/GameLoginModal";
import { audioSystem } from "@/utils/audio";
import { triggerConfetti } from "@/utils/confetti";
import { ArrowLeft, RotateCcw, Trophy, Volume2, VolumeX, Music, Maximize, Minimize } from "lucide-react";

interface Tile {
  id: number;
  lane: number;
  y: number;
  height: number;
  hit: boolean;
  hitProgress?: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface ThemePalette {
  bgTop: [number, number, number];
  bgMid: [number, number, number];
  bgBot: [number, number, number];
  accent: [number, number, number];
  accentLight: [number, number, number];
  tileTop: [number, number, number];
  tileBot: [number, number, number];
}

const LANES = 4;
const CANVAS_WIDTH = 380;
const CANVAS_HEIGHT = 600;
const LANE_WIDTH = CANVAS_WIDTH / LANES;
const BASE_TILE_HEIGHT = 130;
const BASE_SPEED = 4.2;
const LANE_KEYS = ["D", "F", "J", "K"];

// Progressive color palettes: Royal Maroon → Sapphire → Violet
const PALETTES: ThemePalette[] = [
  {
    bgTop: [24, 9, 20],
    bgMid: [15, 7, 19],
    bgBot: [9, 5, 13],
    accent: [225, 29, 72],
    accentLight: [253, 164, 175],
    tileTop: [62, 18, 39],
    tileBot: [24, 9, 20],
  },
  {
    bgTop: [10, 19, 41],
    bgMid: [9, 13, 29],
    bgBot: [6, 8, 18],
    accent: [56, 189, 248],
    accentLight: [186, 230, 253],
    tileTop: [21, 46, 78],
    tileBot: [10, 20, 38],
  },
  {
    bgTop: [22, 12, 46],
    bgMid: [15, 9, 32],
    bgBot: [8, 6, 18],
    accent: [167, 139, 250],
    accentLight: [221, 214, 254],
    tileTop: [49, 26, 86],
    tileBot: [20, 12, 40],
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}

function rgb(c: [number, number, number], alpha = 1): string {
  return alpha >= 1 ? `rgb(${c[0]}, ${c[1]}, ${c[2]})` : `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
}

function getCurrentPalette(scoreVal: number): ThemePalette {
  const stage = Math.min(2, scoreVal / 20); // 0→1 Royal Maroon→Sapphire, 1→2 Sapphire→Violet
  const idx = Math.min(1, Math.floor(stage));
  const t = stage - idx;
  const p0 = PALETTES[idx];
  const p1 = PALETTES[idx + 1];
  return {
    bgTop: lerpColor(p0.bgTop, p1.bgTop, t),
    bgMid: lerpColor(p0.bgMid, p1.bgMid, t),
    bgBot: lerpColor(p0.bgBot, p1.bgBot, t),
    accent: lerpColor(p0.accent, p1.accent, t),
    accentLight: lerpColor(p0.accentLight, p1.accentLight, t),
    tileTop: lerpColor(p0.tileTop, p1.tileTop, t),
    tileBot: lerpColor(p0.tileBot, p1.tileBot, t),
  };
}

const MELODY_FREQUENCIES = [
  659.25, 622.25, 659.25, 622.25, 659.25, 493.88, 587.33, 523.25, 440.00,
  261.63, 329.63, 440.00, 493.88, 329.63, 415.30, 493.88, 523.25, 329.63,
  659.25, 622.25, 659.25, 622.25, 659.25, 493.88, 587.33, 523.25, 440.00,
  587.33, 523.25, 493.88, 440.00, 392.00, 349.23, 329.63, 293.66, 261.63
];

export default function PianoTiles() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [nickname, setNickname] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeLaneIndex, setActiveLaneIndex] = useState<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameId = useRef<number>();
  const hasSubmittedScore = useRef(false);

  const tiles = useRef<Tile[]>([]);
  const nextTileId = useRef(1);
  const noteIndex = useRef(0);
  const speed = useRef(BASE_SPEED);

  // Visual juice refs
  const scoreRef = useRef(0);
  const ripplesRef = useRef<Ripple[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const laneFlashRef = useRef<number[]>([0, 0, 0, 0]);
  const shakeRef = useRef(0);
  const flashAlphaRef = useRef(0);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const playPianoNote = useCallback((index: number) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const freq = MELODY_FREQUENCIES[index % MELODY_FREQUENCIES.length];

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      audioSystem.playCoin();
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("piano_tiles_highscore");
    if (saved) setHighScore(parseInt(saved, 10));

    const savedNick = localStorage.getItem("ju_game_nickname_v2");
    if (savedNick) setNickname(savedNick);

    setIsMuted(audioSystem.isMuted);

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const spawnInitialTiles = useCallback(() => {
    const initial: Tile[] = [];
    nextTileId.current = 1;
    noteIndex.current = 0;
    speed.current = BASE_SPEED;

    for (let i = 0; i < 5; i++) {
      const lane = Math.floor(Math.random() * LANES);
      initial.push({
        id: nextTileId.current++,
        lane,
        y: CANVAS_HEIGHT - (i + 1) * BASE_TILE_HEIGHT,
        height: BASE_TILE_HEIGHT,
        hit: false,
      });
    }
    tiles.current = initial;
  }, []);

  const initGame = useCallback(() => {
    setScore(0);
    scoreRef.current = 0;
    hasSubmittedScore.current = false;
    ripplesRef.current = [];
    sparksRef.current = [];
    laneFlashRef.current = [0, 0, 0, 0];
    shakeRef.current = 0;
    flashAlphaRef.current = 0;
    spawnInitialTiles();
  }, [spawnInitialTiles]);

  const spawnHitEffects = useCallback((tile: Tile) => {
    const cx = tile.lane * LANE_WIDTH + LANE_WIDTH / 2;
    const cy = Math.max(40, Math.min(CANVAS_HEIGHT - 20, tile.y + tile.height / 2));

    ripplesRef.current.push({
      x: cx,
      y: cy,
      radius: 10,
      maxRadius: 68,
      life: 0,
      maxLife: 24,
      color: "#fde68a",
    });

    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.2;
      sparksRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 1.4,
        size: 2 + Math.random() * 3.5,
        life: 0,
        maxLife: 22 + Math.floor(Math.random() * 14),
        color: i % 3 === 0 ? "#ffffff" : i % 2 === 0 ? "#fde047" : "#f59e0b",
      });
    }

    laneFlashRef.current[tile.lane] = 1;
    shakeRef.current = 3.2;
    flashAlphaRef.current = 0.14;
  }, []);

  const handleLaneTap = useCallback((laneIndex: number) => {
    if (gameState !== "playing") return;

    setActiveLaneIndex(laneIndex);
    setTimeout(() => setActiveLaneIndex(null), 120);

    const unhitTiles = tiles.current.filter((t) => !t.hit).sort((a, b) => b.y - a.y);
    const targetTile = unhitTiles[0];

    if (targetTile && targetTile.lane === laneIndex && targetTile.y + targetTile.height >= 0) {
      targetTile.hit = true;
      targetTile.hitProgress = 0;
      spawnHitEffects(targetTile);
      playPianoNote(noteIndex.current++);
      setScore((s) => s + 1);
      speed.current = BASE_SPEED + Math.min(Math.floor((score + 1) / 8) * 0.45, 6.5);
    } else {
      shakeRef.current = 6;
      audioSystem.playGameOver();
      setGameState("gameover");
    }
  }, [gameState, playPianoNote, score, spawnHitEffects]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== CANVAS_WIDTH * dpr || canvas.height !== CANVAS_HEIGHT * dpr) {
      canvas.width = CANVAS_WIDTH * dpr;
      canvas.height = CANVAS_HEIGHT * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const render = () => {
      const palette = getCurrentPalette(scoreRef.current);

      ctx.save();
      if (shakeRef.current > 0.15) {
        const sx = (Math.random() - 0.5) * shakeRef.current * 2;
        const sy = (Math.random() - 0.5) * shakeRef.current * 1.4;
        ctx.translate(sx, sy);
        shakeRef.current *= 0.82;
      } else {
        shakeRef.current = 0;
      }

      // Rich velvet/midnight vertical gradient backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      bgGrad.addColorStop(0, rgb(palette.bgTop));
      bgGrad.addColorStop(0.55, rgb(palette.bgMid));
      bgGrad.addColorStop(1, rgb(palette.bgBot));
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-10, -10, CANVAS_WIDTH + 20, CANVAS_HEIGHT + 20);

      // Subtle vertical stage-light lane glow
      for (let i = 0; i < LANES; i++) {
        const lx = i * LANE_WIDTH;
        const flash = laneFlashRef.current[i];
        const stageGrad = ctx.createLinearGradient(lx, 0, lx, CANVAS_HEIGHT);
        stageGrad.addColorStop(0, rgb(palette.accent, 0.08 + flash * 0.24));
        stageGrad.addColorStop(0.55, rgb(palette.accent, 0.02 + flash * 0.14));
        stageGrad.addColorStop(1, rgb(palette.accent, 0.09 + flash * 0.28));
        ctx.fillStyle = stageGrad;
        ctx.fillRect(lx, 0, LANE_WIDTH, CANVAS_HEIGHT);

        if (flash > 0.01) {
          laneFlashRef.current[i] *= 0.88;
        } else {
          laneFlashRef.current[i] = 0;
        }
      }

      // Subtle center radial stage spotlight
      const spotGrad = ctx.createRadialGradient(
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT * 0.18,
        12,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT * 0.35,
        280
      );
      spotGrad.addColorStop(0, rgb(palette.accentLight, 0.12));
      spotGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = spotGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Lane dividers
      for (let i = 1; i < LANES; i++) {
        const divGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
        divGrad.addColorStop(0, "rgba(255, 255, 255, 0.04)");
        divGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.12)");
        divGrad.addColorStop(1, rgb(palette.accent, 0.25));
        ctx.strokeStyle = divGrad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(i * LANE_WIDTH, 0);
        ctx.lineTo(i * LANE_WIDTH, CANVAS_HEIGHT);
        ctx.stroke();
      }

      // Glowing judgment line near bottom
      ctx.save();
      ctx.shadowColor = rgb(palette.accent);
      ctx.shadowBlur = 14;
      ctx.strokeStyle = rgb(palette.accentLight, 0.72);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_HEIGHT - 8);
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT - 8);
      ctx.stroke();
      ctx.restore();

      if (gameState === "playing") {
        tiles.current.forEach((tile) => {
          tile.y += speed.current;
        });

        const missedTile = tiles.current.find((t) => !t.hit && t.y > CANVAS_HEIGHT);
        if (missedTile) {
          audioSystem.playGameOver();
          setGameState("gameover");
          ctx.restore();
          return;
        }

        const highestTile = tiles.current.reduce((min, t) => (t.y < min.y ? t : min), tiles.current[0]);
        if (highestTile && highestTile.y > -BASE_TILE_HEIGHT) {
          const lane = Math.floor(Math.random() * LANES);
          tiles.current.push({
            id: nextTileId.current++,
            lane,
            y: highestTile.y - BASE_TILE_HEIGHT,
            height: BASE_TILE_HEIGHT,
            hit: false,
          });
        }

        tiles.current = tiles.current.filter((t) => t.y < CANVAS_HEIGHT + 100);
      }

      // Draw glossy gradient tiles
      tiles.current.forEach((tile) => {
        const x = tile.lane * LANE_WIDTH;
        const padX = 4;
        const w = LANE_WIDTH - padX * 2;
        const h = tile.height - 4;

        if (tile.hit) {
          tile.hitProgress = Math.min(1, (tile.hitProgress ?? 0) + 0.08);
          const fade = 1 - tile.hitProgress;
          if (fade > 0.02) {
            ctx.save();
            ctx.globalAlpha = fade * 0.45;
            const hitGrad = ctx.createLinearGradient(x, tile.y, x, tile.y + h);
            hitGrad.addColorStop(0, rgb(palette.accentLight, 0.55));
            hitGrad.addColorStop(1, rgb(palette.accent, 0.15));
            ctx.fillStyle = hitGrad;
            ctx.beginPath();
            ctx.roundRect(x + padX, tile.y, w, h, 8);
            ctx.fill();
            ctx.restore();
          }
        } else {
          ctx.save();
          // Soft ambient glow shadow
          ctx.shadowColor = rgb(palette.accent, 0.45);
          ctx.shadowBlur = 12;

          // Rich glossy gradient body
          const grad = ctx.createLinearGradient(x, tile.y, x, tile.y + h);
          grad.addColorStop(0, rgb(palette.tileTop));
          grad.addColorStop(0.55, rgb(palette.bgMid));
          grad.addColorStop(1, rgb(palette.tileBot));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x + padX, tile.y, w, h, 8);
          ctx.fill();

          // Rim outline
          ctx.shadowBlur = 0;
          ctx.strokeStyle = rgb(palette.accent, 0.85);
          ctx.lineWidth = 1.8;
          ctx.stroke();

          // Crisp top gloss highlight strip
          const glossGrad = ctx.createLinearGradient(x + padX, tile.y + 2, x + padX, tile.y + 28);
          glossGrad.addColorStop(0, "rgba(255, 255, 255, 0.42)");
          glossGrad.addColorStop(0.4, "rgba(255, 255, 255, 0.1)");
          glossGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = glossGrad;
          ctx.beginPath();
          ctx.roundRect(x + padX + 2, tile.y + 2, w - 4, 24, [6, 6, 2, 2]);
          ctx.fill();

          // Crisp top edge sheen line
          ctx.strokeStyle = rgb(palette.accentLight, 0.9);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + padX + 8, tile.y + 2);
          ctx.lineTo(x + padX + w - 8, tile.y + 2);
          ctx.stroke();

          // Center glowing jewel / key dot
          const cx = x + LANE_WIDTH / 2;
          const cy = tile.y + h / 2;
          const dotGlow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 18);
          dotGlow.addColorStop(0, rgb(palette.accentLight, 0.9));
          dotGlow.addColorStop(0.4, rgb(palette.accent, 0.35));
          dotGlow.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = dotGlow;
          ctx.beginPath();
          ctx.arc(cx, cy, 18, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
          ctx.beginPath();
          ctx.arc(cx, cy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      // Subtle keycap labels at bottom of each lane
      ctx.save();
      ctx.font = "700 11px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < LANES; i++) {
        ctx.fillStyle = rgb(palette.accentLight, 0.32 + laneFlashRef.current[i] * 0.55);
        ctx.fillText(LANE_KEYS[i], i * LANE_WIDTH + LANE_WIDTH / 2, CANVAS_HEIGHT - 22);
      }
      ctx.restore();

      // Hit ripple rings
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i];
        r.life += 1;
        const t = r.life / r.maxLife;
        if (t >= 1) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        const currR = lerp(r.radius, r.maxRadius, 1 - Math.pow(1 - t, 3));
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.85;
        ctx.strokeStyle = r.color;
        ctx.shadowColor = "#fbbf24";
        ctx.shadowBlur = 12;
        ctx.lineWidth = 3 * (1 - t) + 0.8;
        ctx.beginPath();
        ctx.arc(r.x, r.y, currR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Golden spark particles
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const sp = sparksRef.current[i];
        sp.life += 1;
        if (sp.life >= sp.maxLife) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.14;
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.shadowColor = "#fbbf24";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle screen flash on tap
      if (flashAlphaRef.current > 0.005) {
        ctx.fillStyle = rgb(palette.accentLight, flashAlphaRef.current);
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        flashAlphaRef.current *= 0.8;
      } else {
        flashAlphaRef.current = 0;
      }

      ctx.restore();
      animFrameId.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [gameState]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT") return;

      if (e.key === "d" || e.key === "D" || e.key === "1") handleLaneTap(0);
      else if (e.key === "f" || e.key === "F" || e.key === "2") handleLaneTap(1);
      else if (e.key === "j" || e.key === "J" || e.key === "3") handleLaneTap(2);
      else if (e.key === "k" || e.key === "K" || e.key === "4") handleLaneTap(3);
      else if (e.code === "Space" && gameState !== "playing") {
        if (gameState === "start" && nickname.trim()) {
          setGameState("playing");
          initGame();
        } else if (gameState === "gameover") {
          setGameState("playing");
          initGame();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gameState, nickname, handleLaneTap, initGame]);

  useEffect(() => {
    if (gameState === "gameover" && score > 0 && nickname.trim() && !hasSubmittedScore.current) {
      hasSubmittedScore.current = true;

      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem("piano_tiles_highscore", score.toString());
        triggerConfetti();
      }

      const submit = async () => {
        try {
          await supabase.from("game_scores").insert({
            nickname: nickname.trim().substring(0, 40),
            game_name: "piano_tiles_v1",
            score: score,
          });
        } catch (err) {
          console.error("Score submit error", err);
        }
      };
      submit();
    }
  }, [gameState, score, nickname, highScore]);

  const handleStartGame = (name: string) => {
    const finalName = name.trim().substring(0, 40);
    setNickname(finalName);
    localStorage.setItem("ju_game_nickname_v2", finalName);
    setGameState("playing");
    initGame();
  };

  const toggleSound = () => {
    const muted = audioSystem.toggleMute();
    setIsMuted(muted);
  };

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] text-white flex flex-col overflow-hidden select-none z-50"
      style={{
        background:
          "radial-gradient(circle at 50% 10%, rgba(190, 24, 93, 0.16), transparent 46%), linear-gradient(170deg, #100716 0%, #090613 55%, #06060f 100%)",
        fontFamily: "'Outfit', sans-serif",
      }}
    >
      {/* Top Header Navbar */}
      <div className="w-full px-3 py-2 flex items-center justify-between shrink-0 bg-[#12091c]/80 backdrop-blur-md border-b border-white/10 z-20">
        <Link
          to="/game"
          className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors py-1.5 px-3 rounded-xl bg-white/5 border border-white/10"
        >
          <ArrowLeft className="w-4 h-4" />
          Game Zone
        </Link>

        {/* Live Score Counter */}
        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-xl bg-[#0c0716]/90 border border-rose-400/25 shadow-[0_0_16px_rgba(244,63,94,0.14)] flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-amber-300" />
            <span
              className="text-base font-black text-amber-200 tabular-nums"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              {score}
            </span>
          </div>
          <div className="hidden xs:flex px-2.5 py-1 rounded-xl bg-[#0c0716]/90 border border-white/10 items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span
              className="text-xs font-bold text-amber-300 tabular-nums"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              {highScore}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleSound}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white transition-colors"
            title="Fullscreen"
          >
            {isFullscreen ? <Minimize className="w-4 h-4 text-sky-400" /> : <Maximize className="w-4 h-4" />}
          </button>
          <GameLeaderboard gameName="piano_tiles_v1" />
        </div>
      </div>

      {/* Main Full-Height Play Area */}
      <div className="flex-1 w-full min-h-0 relative flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        <div
          className="relative w-full h-full max-w-[420px] max-h-[660px] rounded-3xl overflow-hidden flex items-center justify-center"
          style={{
            border: "1.5px solid rgba(255, 255, 255, 0.14)",
            boxShadow:
              "0 28px 70px rgba(0, 0, 0, 0.72), 0 0 42px rgba(167, 139, 250, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
            background: "#090613",
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-full object-contain block"
          />

          {/* 4 Interactive Touch Overlay Columns */}
          <div className="absolute inset-0 grid grid-cols-4 z-10">
            {[0, 1, 2, 3].map((lane) => (
              <div
                key={lane}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleLaneTap(lane);
                }}
                className={`h-full cursor-pointer transition-colors duration-100 ${
                  activeLaneIndex === lane ? "bg-amber-300/10" : "active:bg-white/5"
                }`}
              />
            ))}
          </div>

          {/* Game Over Screen */}
          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-[#080510]/85 backdrop-blur-md flex flex-col items-center justify-center p-6 z-30">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-xs text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-rose-300 flex items-center justify-center mx-auto mb-4 shadow-[0_0_24px_rgba(244,63,94,0.2)]">
                  <Music className="w-8 h-8" />
                </div>

                <h2
                  className="text-2xl font-black text-white mb-1 tracking-tight"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Missed a Tile!
                </h2>
                <p className="text-sm text-slate-400 mb-6">Stay on the beat and tap fast</p>

                <div className="bg-[#120b1f] border border-white/10 rounded-2xl p-4 mb-6 shadow-inner">
                  <div className="flex justify-between items-center mb-2 pb-2 border-b border-white/10">
                    <span className="text-sm font-semibold text-slate-400">Tiles Count</span>
                    <span
                      className="text-2xl font-black text-white tabular-nums"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      {score}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-slate-400 flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-amber-400" />
                      High Score
                    </span>
                    <span
                      className="text-xl font-black text-amber-400 tabular-nums"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      {Math.max(score, highScore)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setGameState("playing");
                    initGame();
                    audioSystem.playClick();
                  }}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-rose-500 via-violet-500 to-indigo-600 text-white font-bold text-base shadow-xl shadow-violet-500/25 hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  <RotateCcw className="w-5 h-5" />
                  Play Again
                </button>
              </motion.div>
            </div>
          )}
        </div>
      </div>

      {/* Start Game Modal - At Root Level */}
      {gameState === "start" && (
        <GameLoginModal
          gameTitle="Piano Tiles"
          onStart={handleStartGame}
        />
      )}
    </div>
  );
}
