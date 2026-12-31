import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import GameLeaderboard from "@/components/GameLeaderboard";
import GameLoginModal from "@/components/GameLoginModal";
import { audioSystem } from "@/utils/audio";
import { triggerConfetti } from "@/utils/confetti";
import { Play, RotateCcw, Trophy, Volume2, VolumeX, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const GAME_WIDTH = 400;
const GAME_HEIGHT = 600;
const GROUND_HEIGHT = 76;
const PLAY_HEIGHT = GAME_HEIGHT - GROUND_HEIGHT;

const GRAVITY = 0.42;
const JUMP_VELOCITY = -7.6;
const MAX_FALL_SPEED = 11.5;
const BIRD_X = 92;
const BIRD_RADIUS = 16;
const PIPE_WIDTH = 64;
const BASE_PIPE_SPEED = 2.6;
const BASE_PIPE_GAP = 168;
const MIN_PIPE_GAP = 128;
const PIPE_SPAWN_SPACING = 225;

interface Pipe {
  x: number;
  topHeight: number;
  gap: number;
  passed: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
  spark?: boolean;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  alpha: number;
}

export default function FlappyJU() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem("flappy_ju_highscore");
    return saved ? parseInt(saved, 10) || 0 : 0;
  });
  const [isNewBest, setIsNewBest] = useState(false);
  const [muted, setMuted] = useState(false);
  const [nickname, setNickname] = useState(() => localStorage.getItem("ju_game_nickname_v2") || "");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const stateRef = useRef<"start" | "playing" | "gameover">("start");
  const gameOverAtRef = useRef<number>(0);
  const hasSubmittedRef = useRef(false);

  // Live physics refs (zero React re-renders per frame)
  const birdYRef = useRef(PLAY_HEIGHT / 2);
  const birdVelRef = useRef(0);
  const wingPhaseRef = useRef(0);
  const pipesRef = useRef<Pipe[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatsRef = useRef<FloatingText[]>([]);
  const groundOffsetRef = useRef(0);
  const cloudOffsetRef = useRef(0);
  const scoreRef = useRef(0);
  const shakeRef = useRef(0);
  const mutedRef = useRef(false);

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const spawnParticles = useCallback((x: number, y: number, color: string, count = 10, spark = false) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = spark ? 1.8 + Math.random() * 3.8 : 1.6 + Math.random() * 3.4;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (spark ? 0.5 : 0.8),
        radius: spark ? 2 + Math.random() * 2.8 : 2.5 + Math.random() * 3.5,
        alpha: 1,
        color,
        spark,
      });
    }
  }, []);

  const resetRound = useCallback(() => {
    birdYRef.current = PLAY_HEIGHT / 2 - 20;
    birdVelRef.current = JUMP_VELOCITY;
    pipesRef.current = [];
    particlesRef.current = [];
    floatsRef.current = [];
    scoreRef.current = 0;
    shakeRef.current = 0;
    hasSubmittedRef.current = false;
    setScore(0);
    setIsNewBest(false);
    lastTimeRef.current = performance.now();
  }, []);

  const finishGame = useCallback(() => {
    if (stateRef.current === "gameover") return;
    stateRef.current = "gameover";
    gameOverAtRef.current = performance.now();
    shakeRef.current = 12;
    spawnParticles(BIRD_X, birdYRef.current, "#fbbf24", 18);
    spawnParticles(BIRD_X, birdYRef.current, "#e11d48", 12);
    if (!mutedRef.current) audioSystem.playGameOver();

    const finalScore = scoreRef.current;
    const prevBest = parseInt(localStorage.getItem("flappy_ju_highscore") || "0", 10) || 0;
    if (finalScore > prevBest) {
      localStorage.setItem("flappy_ju_highscore", String(finalScore));
      setHighScore(finalScore);
      setIsNewBest(true);
    }

    setGameState("gameover");
  }, [spawnParticles]);

  const startGame = useCallback(() => {
    if (!nickname.trim()) return;
    resetRound();
    stateRef.current = "playing";
    setGameState("playing");
    if (!mutedRef.current) audioSystem.playClick();
  }, [nickname, resetRound]);

  const flap = useCallback(() => {
    if (stateRef.current === "start") {
      startGame();
      return;
    }
    if (stateRef.current === "playing") {
      birdVelRef.current = JUMP_VELOCITY;
      spawnParticles(BIRD_X - 10, birdYRef.current + 6, "rgba(254, 243, 199, 0.9)", 5);
      if (!mutedRef.current) audioSystem.playJump();
      return;
    }
    if (stateRef.current === "gameover") {
      if (performance.now() - gameOverAtRef.current > 450) {
        startGame();
      }
    }
  }, [spawnParticles, startGame]);

  // Keyboard support (Space / ArrowUp / W)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT") return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [flap]);

  // Score submission once per round
  useEffect(() => {
    if (gameState !== "gameover" || score <= 0 || !nickname.trim() || hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    const submit = async () => {
      try {
        await supabase.from("game_scores").insert({
          nickname: nickname.trim().slice(0, 40),
          game_name: "flappy_v3",
          score,
        });
        if (score >= 5) triggerConfetti();
      } catch {
        // Silent fail if offline
      }
    };
    void submit();
  }, [gameState, score, nickname]);

  // Main HiDPI Canvas loop (delta-time normalized for 60Hz/90Hz/120Hz phones)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = GAME_WIDTH * dpr;
    canvas.height = GAME_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    lastTimeRef.current = performance.now();

    const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    const drawBackground = (dt: number) => {
      // Rich Jahangirnagar sunset sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, PLAY_HEIGHT);
      sky.addColorStop(0, "#3b0a22");
      sky.addColorStop(0.45, "#7c1d3d");
      sky.addColorStop(0.78, "#c24156");
      sky.addColorStop(1, "#f59e0b");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, GAME_WIDTH, PLAY_HEIGHT);

      // Warm glowing sun behind campus
      const sunGrad = ctx.createRadialGradient(290, 260, 12, 290, 260, 130);
      sunGrad.addColorStop(0, "rgba(254, 240, 138, 0.95)");
      sunGrad.addColorStop(0.35, "rgba(251, 191, 36, 0.45)");
      sunGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(290, 260, 130, 0, Math.PI * 2);
      ctx.fill();

      // Subtle twinkling stars near top
      const pulse = cloudOffsetRef.current * 0.08;
      const stars = [
        [34, 48, 1.5], [96, 86, 1.2], [178, 38, 2], [244, 92, 1.3],
        [330, 56, 1.8], [372, 118, 1.2], [134, 124, 1.1],
      ];
      stars.forEach(([sx, sy, sr], idx) => {
        ctx.fillStyle = `rgba(255, 250, 235, ${0.38 + 0.32 * Math.sin(pulse + idx * 1.4)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });

      // Soft horizon atmospheric glow
      const haze = ctx.createLinearGradient(0, PLAY_HEIGHT - 160, 0, PLAY_HEIGHT);
      haze.addColorStop(0, "rgba(253, 186, 116, 0)");
      haze.addColorStop(1, "rgba(253, 224, 71, 0.22)");
      ctx.fillStyle = haze;
      ctx.fillRect(0, PLAY_HEIGHT - 160, GAME_WIDTH, 160);

      // Parallax clouds (far & mid depth layers)
      if (stateRef.current !== "gameover") {
        cloudOffsetRef.current = (cloudOffsetRef.current + 0.35 * dt) % (GAME_WIDTH + 160);
      }
      const drawCloud = (cx: number, cy: number, scale: number, alpha = 0.16) => {
        ctx.fillStyle = `rgba(255, 241, 242, ${alpha})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 20 * scale, 0, Math.PI * 2);
        ctx.arc(cx + 18 * scale, cy - 8 * scale, 24 * scale, 0, Math.PI * 2);
        ctx.arc(cx + 40 * scale, cy, 18 * scale, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud((360 - cloudOffsetRef.current * 0.45 + 560) % 560 - 80, 96, 0.72, 0.1);
      drawCloud((360 - cloudOffsetRef.current + 560) % 560 - 80, 128, 0.9, 0.16);
      drawCloud((140 - cloudOffsetRef.current * 0.7 + 560) % 560 - 80, 195, 1.15, 0.14);

      // Distant parallax rolling hills (atmospheric depth)
      const hillShift = (cloudOffsetRef.current * 0.55) % GAME_WIDTH;
      ctx.fillStyle = "rgba(76, 16, 40, 0.34)";
      for (let h = -1; h <= 1; h++) {
        const ox = h * GAME_WIDTH - hillShift;
        ctx.beginPath();
        ctx.moveTo(ox, PLAY_HEIGHT);
        ctx.quadraticCurveTo(ox + 90, PLAY_HEIGHT - 128, ox + 200, PLAY_HEIGHT - 88);
        ctx.quadraticCurveTo(ox + 310, PLAY_HEIGHT - 52, ox + 400, PLAY_HEIGHT - 102);
        ctx.lineTo(ox + 400, PLAY_HEIGHT);
        ctx.closePath();
        ctx.fill();
      }

      // Far campus silhouette (with JU Shaheed Minar-inspired arch)
      ctx.fillStyle = "rgba(44, 8, 24, 0.56)";
      ctx.beginPath();
      ctx.moveTo(0, PLAY_HEIGHT);
      ctx.lineTo(0, PLAY_HEIGHT - 64);
      ctx.lineTo(35, PLAY_HEIGHT - 64);
      ctx.lineTo(35, PLAY_HEIGHT - 96);
      ctx.lineTo(52, PLAY_HEIGHT - 110);
      ctx.lineTo(68, PLAY_HEIGHT - 96);
      ctx.lineTo(68, PLAY_HEIGHT - 60);
      ctx.lineTo(130, PLAY_HEIGHT - 60);
      ctx.lineTo(145, PLAY_HEIGHT - 90);
      ctx.lineTo(175, PLAY_HEIGHT - 90);
      ctx.lineTo(190, PLAY_HEIGHT - 55);
      ctx.lineTo(250, PLAY_HEIGHT - 55);
      ctx.lineTo(270, PLAY_HEIGHT - 122);
      ctx.lineTo(286, PLAY_HEIGHT - 122);
      ctx.lineTo(306, PLAY_HEIGHT - 55);
      ctx.lineTo(348, PLAY_HEIGHT - 55);
      ctx.lineTo(366, PLAY_HEIGHT - 84);
      ctx.lineTo(400, PLAY_HEIGHT - 74);
      ctx.lineTo(400, PLAY_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // Subtle foreground parallax treeline silhouette for richer depth
      const treeShift = (cloudOffsetRef.current * 1.15) % 200;
      ctx.fillStyle = "rgba(26, 6, 16, 0.42)";
      for (let tx = -200; tx < GAME_WIDTH + 200; tx += 100) {
        const bx = tx - treeShift;
        ctx.beginPath();
        ctx.arc(bx + 20, PLAY_HEIGHT - 18, 26, Math.PI, 0);
        ctx.arc(bx + 54, PLAY_HEIGHT - 14, 22, Math.PI, 0);
        ctx.arc(bx + 84, PLAY_HEIGHT - 20, 24, Math.PI, 0);
        ctx.lineTo(bx + 108, PLAY_HEIGHT);
        ctx.lineTo(bx - 6, PLAY_HEIGHT);
        ctx.closePath();
        ctx.fill();
      }
    };

    const drawPipes = () => {
      for (const p of pipesRef.current) {
        const bottomY = p.topHeight + p.gap;
        const bottomH = PLAY_HEIGHT - bottomY;

        const drawPillar = (x: number, y: number, h: number, isTop: boolean) => {
          if (h <= 0) return;
          const grad = ctx.createLinearGradient(x, 0, x + PIPE_WIDTH, 0);
          grad.addColorStop(0, "#14532d");
          grad.addColorStop(0.28, "#22c55e");
          grad.addColorStop(0.55, "#4ade80");
          grad.addColorStop(1, "#0f3d21");
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, PIPE_WIDTH, h);

          // Glossy side highlight
          ctx.fillStyle = "rgba(255,255,255,0.18)";
          ctx.fillRect(x + 12, y, 8, h);

          // Gold-trimmed pillar cap
          const capY = isTop ? y + h - 24 : y;
          const capGrad = ctx.createLinearGradient(x - 5, 0, x + PIPE_WIDTH + 5, 0);
          capGrad.addColorStop(0, "#15803d");
          capGrad.addColorStop(0.4, "#4ade80");
          capGrad.addColorStop(1, "#14532d");
          ctx.fillStyle = capGrad;
          drawRoundRect(x - 5, capY, PIPE_WIDTH + 10, 24, 6);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#fef08a";
          ctx.stroke();
        };

        drawPillar(p.x, 0, p.topHeight, true);
        drawPillar(p.x, bottomY, bottomH, false);
      }
    };

    const drawGround = (dt: number, pipeSpeed: number) => {
      if (stateRef.current === "playing") {
        groundOffsetRef.current = (groundOffsetRef.current + pipeSpeed * dt) % 36;
      }

      // Grass rim
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(0, PLAY_HEIGHT, GAME_WIDTH, 14);
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(0, PLAY_HEIGHT, GAME_WIDTH, 4);

      // Scrolling chevron stripes on grass
      ctx.fillStyle = "rgba(20, 83, 45, 0.35)";
      for (let gx = -36; gx < GAME_WIDTH + 36; gx += 36) {
        const px = gx - groundOffsetRef.current;
        ctx.beginPath();
        ctx.moveTo(px, PLAY_HEIGHT + 14);
        ctx.lineTo(px + 12, PLAY_HEIGHT);
        ctx.lineTo(px + 24, PLAY_HEIGHT);
        ctx.lineTo(px + 12, PLAY_HEIGHT + 14);
        ctx.closePath();
        ctx.fill();
      }

      // Deep campus earth base
      const earth = ctx.createLinearGradient(0, PLAY_HEIGHT + 14, 0, GAME_HEIGHT);
      earth.addColorStop(0, "#4a1c28");
      earth.addColorStop(1, "#240a11");
      ctx.fillStyle = earth;
      ctx.fillRect(0, PLAY_HEIGHT + 14, GAME_WIDTH, GROUND_HEIGHT - 14);

      // Subtle gold divider line
      ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
      ctx.fillRect(0, PLAY_HEIGHT + 14, GAME_WIDTH, 2);
    };

    const drawBird = (dt: number) => {
      wingPhaseRef.current += (stateRef.current === "playing" ? 0.32 : 0.14) * dt;
      const tilt =
        stateRef.current === "start"
          ? Math.sin(wingPhaseRef.current * 0.6) * 0.12
          : Math.max(-0.48, Math.min(1.15, birdVelRef.current * 0.085));

      ctx.save();
      ctx.translate(BIRD_X, birdYRef.current);
      ctx.rotate(tilt);

      // Soft aura glow
      const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 26);
      glow.addColorStop(0, "rgba(251, 191, 36, 0.4)");
      glow.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      // Animated wing
      const wingY = Math.sin(wingPhaseRef.current) * 6;
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(-7, 2 + wingY * 0.5, 11, 7, -0.3 + wingY * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Golden JU-52 student bird body
      const bodyGrad = ctx.createRadialGradient(-4, -5, 3, 0, 0, 19);
      bodyGrad.addColorStop(0, "#fef08a");
      bodyGrad.addColorStop(0.65, "#f59e0b");
      bodyGrad.addColorStop(1, "#b45309");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#451a03";
      ctx.stroke();

      // Graduation cap (mortarboard)
      ctx.fillStyle = "#701222";
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(0, -19);
      ctx.lineTo(14, -12);
      ctx.lineTo(0, -7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Tassel
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, -12);
      ctx.lineTo(13, -3 + wingY * 0.25);
      ctx.stroke();

      // Crisp eye
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(8, -3, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(9.5, -3, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(10.5, -4, 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Beak
      ctx.fillStyle = "#ea580c";
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(25, 3.5);
      ctx.lineTo(15, 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#7c2d12";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.restore();
    };

    const drawEffects = (dt: number) => {
      // Particles (including golden diamond sparks on pipe pass)
      particlesRef.current = particlesRef.current.filter((pt) => pt.alpha > 0.03);
      for (const pt of particlesRef.current) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.spark ? 0.08 : 0.14) * dt;
        pt.alpha -= (pt.spark ? 0.028 : 0.032) * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.alpha);
        ctx.fillStyle = pt.color;
        if (pt.spark) {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(Math.PI / 4);
          ctx.shadowColor = "#fde047";
          ctx.shadowBlur = 8;
          const r = pt.radius * (0.7 + pt.alpha * 0.5);
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.4);
          ctx.lineTo(r * 0.45, -r * 0.45);
          ctx.lineTo(r * 1.4, 0);
          ctx.lineTo(r * 0.45, r * 0.45);
          ctx.lineTo(0, r * 1.4);
          ctx.lineTo(-r * 0.45, r * 0.45);
          ctx.lineTo(-r * 1.4, 0);
          ctx.lineTo(-r * 0.45, -r * 0.45);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Floating +1 text
      floatsRef.current = floatsRef.current.filter((ft) => ft.alpha > 0.02);
      for (const ft of floatsRef.current) {
        ft.y += ft.vy * dt;
        ft.alpha -= 0.028 * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.font = "800 22px 'Outfit', sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = "#fde047";
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(Math.max((now - lastTimeRef.current) / 16.6667, 0.2), 2);
      lastTimeRef.current = now;

      const dynamicSpeed = BASE_PIPE_SPEED + Math.min(scoreRef.current * 0.06, 2.0);
      const dynamicGap = Math.max(MIN_PIPE_GAP, BASE_PIPE_GAP - scoreRef.current * 1.4);

      if (stateRef.current === "start") {
        birdYRef.current = PLAY_HEIGHT / 2 - 20 + Math.sin(now / 260) * 10;
      } else if (stateRef.current === "playing") {
        birdVelRef.current = Math.min(birdVelRef.current + GRAVITY * dt, MAX_FALL_SPEED);
        birdYRef.current += birdVelRef.current * dt;

        // Ceiling clamp
        if (birdYRef.current < BIRD_RADIUS) {
          birdYRef.current = BIRD_RADIUS;
          birdVelRef.current = 0;
        }

        // Ground collision (immediately stop & return!)
        if (birdYRef.current + BIRD_RADIUS >= PLAY_HEIGHT) {
          birdYRef.current = PLAY_HEIGHT - BIRD_RADIUS;
          finishGame();
        } else {
          // Spawn new pipes smoothly
          const list = pipesRef.current;
          if (list.length === 0 || list[list.length - 1].x < GAME_WIDTH - PIPE_SPAWN_SPACING) {
            const minTop = 58;
            const maxTop = PLAY_HEIGHT - dynamicGap - 58;
            const topHeight = minTop + Math.random() * Math.max(40, maxTop - minTop);
            list.push({ x: GAME_WIDTH + 10, topHeight, gap: dynamicGap, passed: false });
          }

          // Move & collide
          const hitPad = 4; // Fair forgiving hitbox
          const birdL = BIRD_X - BIRD_RADIUS + hitPad;
          const birdR = BIRD_X + BIRD_RADIUS - hitPad;
          const birdT = birdYRef.current - BIRD_RADIUS + hitPad;
          const birdB = birdYRef.current + BIRD_RADIUS - hitPad;

          for (const p of list) {
            p.x -= dynamicSpeed * dt;

            if (birdR > p.x && birdL < p.x + PIPE_WIDTH) {
              if (birdT < p.topHeight || birdB > p.topHeight + p.gap) {
                finishGame();
                break;
              }
            }

            if (!p.passed && p.x + PIPE_WIDTH < BIRD_X - BIRD_RADIUS) {
              p.passed = true;
              scoreRef.current += 1;
              setScore(scoreRef.current);
              floatsRef.current.push({
                x: BIRD_X,
                y: birdYRef.current - 26,
                vy: -1.6,
                text: "+1",
                alpha: 1,
              });
              spawnParticles(BIRD_X + 12, birdYRef.current, "#fde047", 9, true);
              spawnParticles(BIRD_X + 8, birdYRef.current, "#fef9c3", 4, true);
              if (!mutedRef.current) audioSystem.playCoin();
            }
          }

          pipesRef.current = list.filter((p) => p.x + PIPE_WIDTH > -20);
        }
      }

      // Render with micro screen-shake on crash
      ctx.save();
      if (shakeRef.current > 0.2) {
        const sx = (Math.random() - 0.5) * shakeRef.current;
        const sy = (Math.random() - 0.5) * shakeRef.current;
        ctx.translate(sx, sy);
        shakeRef.current *= 0.85;
      }

      drawBackground(dt);
      drawPipes();
      drawGround(dt, dynamicSpeed);
      drawBird(dt);
      drawEffects(dt);

      // Live crisp score badge inside canvas during play
      if (stateRef.current === "playing") {
        ctx.font = "900 46px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.strokeStyle = "rgba(59, 10, 34, 0.8)";
        ctx.lineWidth = 8;
        ctx.strokeText(String(scoreRef.current), GAME_WIDTH / 2, 66);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(String(scoreRef.current), GAME_WIDTH / 2, 66);
      }

      ctx.restore();

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [finishGame, spawnParticles]);

  return (
    <div className="min-h-screen bg-background text-foreground py-6 pb-28 md:pb-10 px-4 flex flex-col items-center">
      {/* Top Bar */}
      <div className="w-full max-w-[400px] mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            to="/game"
            className="p-2 rounded-xl bg-card border border-border hover:border-primary/40 text-foreground transition-colors"
            title="Back to Game Hub"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-display text-xl font-extrabold leading-tight">Flappy Student</h1>
            <p className="text-xs text-muted-foreground">JU Campus Arcade</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-card border border-border text-right">
            <p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center justify-end gap-1">
              <Trophy className="h-3 w-3 text-amber-500" /> Best Score
            </p>
            <p className="font-display text-base font-black text-primary leading-none">{highScore}</p>
          </div>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="p-2.5 rounded-xl bg-card border border-border hover:border-primary/40 text-foreground transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4 text-muted-foreground" /> : <Volume2 className="h-4 w-4 text-primary" />}
          </button>
        </div>
      </div>

      {/* Responsive HiDPI Canvas Stage */}
      <div
        className="relative w-full max-w-[400px] rounded-3xl overflow-hidden shadow-2xl shadow-primary/20 border-4 border-[#701222]/70 ring-1 ring-amber-400/30 select-none touch-none cursor-pointer bg-[#3b0a22]"
        style={{ aspectRatio: `${GAME_WIDTH} / ${GAME_HEIGHT}` }}
        onPointerDown={(e) => {
          if ((e.target as Element).closest("button, input, a, .z-30")) return;
          flap();
        }}
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Start Overlay */}
        <AnimatePresence>
          {gameState === "start" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/35 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center z-20"
            >
              <div className="bg-[#3b0a22]/85 border border-amber-300/40 rounded-3xl p-6 shadow-2xl space-y-4 w-full max-w-[290px]">
                <div className="inline-flex px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-bold tracking-wide">
                  JU-52 SPECIAL EDITION
                </div>
                <h2 className="font-display text-2xl font-black text-white">Fly Across Campus!</h2>
                <p className="text-xs text-white/80 leading-relaxed">
                  Tap the screen or press <kbd className="px-1.5 py-0.5 rounded bg-white/15 font-mono text-[11px]">Space</kbd> to dodge the obstacles.
                </p>
                {nickname ? (
                  <button
                    type="button"
                    onClick={startGame}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 text-stone-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-transform active:scale-95"
                  >
                    <Play className="h-4 w-4 fill-current" /> Start Game
                  </button>
                ) : (
                  <p className="text-xs text-amber-300 font-semibold">Enter your name below to start</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game Over Overlay */}
        <AnimatePresence>
          {gameState === "gameover" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center p-6 z-20"
            >
              <div className="bg-card text-foreground border border-border rounded-3xl p-6 shadow-2xl w-full max-w-[290px] text-center space-y-4">
                {isNewBest && (
                  <span className="inline-flex px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black">
                    🏆 New Best Score!
                  </span>
                )}
                <h2 className="font-display text-2xl font-black">Game Over!</h2>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-muted/70 border border-border p-3">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Score</p>
                    <p className="font-display text-3xl font-black text-primary">{score}</p>
                  </div>
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3">
                    <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase">Best</p>
                    <p className="font-display text-3xl font-black text-amber-600 dark:text-amber-400">{highScore}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startGame}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#7C1232] to-[#590C22] hover:from-[#8F163A] hover:to-[#69102A] text-white font-display font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-transform active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" /> Play Again
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Leaderboard */}
      <div className="w-full max-w-[400px] mt-8">
        <GameLeaderboard gameName="flappy_v3" />
      </div>

      <GameLoginModal onLogin={(name) => setNickname(name)} />
    </div>
  );
}
