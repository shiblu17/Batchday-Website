import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import GameLeaderboard from "@/components/GameLeaderboard";
import GameLoginModal from "@/components/GameLoginModal";
import { audioSystem } from "@/utils/audio";
import { triggerConfetti } from "@/utils/confetti";
import { ArrowLeft, RotateCcw, Trophy, Volume2, VolumeX, Heart, Zap, Maximize, Minimize } from "lucide-react";

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  isFireball: boolean;
  trail?: { x: number; y: number }[];
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp?: number;
  color: string;
}

interface PowerUp {
  x: number;
  y: number;
  type: "multiball" | "wide" | "fireball";
  vy: number;
}

interface ChipParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  vAngle: number;
  color: string;
  life: number;
  maxLife: number;
}

interface HitRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 580;
const PADDLE_HEIGHT = 12;
const BASE_PADDLE_WIDTH = 80;

function shadeHex(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + Math.round(2.55 * percent)));
  return `rgb(${r}, ${g}, ${b})`;
}

export default function BrickBreaker() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [nickname, setNickname] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameId = useRef<number>();
  const hasSubmittedScore = useRef(false);

  // Game Engine Refs
  const paddleX = useRef((CANVAS_WIDTH - BASE_PADDLE_WIDTH) / 2);
  const paddleWidth = useRef(BASE_PADDLE_WIDTH);
  const balls = useRef<Ball[]>([]);
  const bricks = useRef<Brick[]>([]);
  const powerUps = useRef<PowerUp[]>([]);

  // Visual Juice Refs
  const particlesRef = useRef<ChipParticle[]>([]);
  const ringsRef = useRef<HitRing[]>([]);
  const shakeRef = useRef(0);
  const paddleHitFlashRef = useRef(0);

  const playBrickSound = useCallback((freq = 440) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch (e) {
      audioSystem.playCoin();
    }
  }, []);

  const spawnBrickParticles = useCallback((brick: Brick, destroyed: boolean) => {
    const count = destroyed ? 14 : 6;
    for (let i = 0; i < count; i++) {
      const px = brick.x + Math.random() * brick.w;
      const py = brick.y + Math.random() * brick.h;
      const angle = Math.random() * Math.PI * 2;
      const spd = destroyed ? 1.5 + Math.random() * 4.2 : 1 + Math.random() * 2.5;
      particlesRef.current.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 1.2,
        w: destroyed ? 4 + Math.random() * 5 : 2.5 + Math.random() * 3,
        h: destroyed ? 2.5 + Math.random() * 4 : 2 + Math.random() * 2.5,
        angle: Math.random() * Math.PI,
        vAngle: (Math.random() - 0.5) * 0.35,
        color: i % 4 === 0 ? "#ffffff" : brick.color,
        life: 0,
        maxLife: destroyed ? 28 + Math.floor(Math.random() * 18) : 16 + Math.floor(Math.random() * 10),
      });
    }
    if (destroyed) {
      ringsRef.current.push({
        x: brick.x + brick.w / 2,
        y: brick.y + brick.h / 2,
        radius: 6,
        maxRadius: 34,
        color: brick.color,
        life: 0,
        maxLife: 18,
      });
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("brick_breaker_highscore");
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

  const spawnBricks = useCallback(() => {
    const rows = 5;
    const cols = 7;
    const padding = 6;
    const brickW = (CANVAS_WIDTH - 24 - (cols - 1) * padding) / cols;
    const brickH = 18;
    const startY = 60;

    const newBricks: Brick[] = [];
    const colors = [
      { hp: 3, hex: "#f59e0b" },
      { hp: 2, hex: "#ec4899" },
      { hp: 1, hex: "#06b6d4" },
      { hp: 1, hex: "#10b981" },
      { hp: 1, hex: "#8b5cf6" },
    ];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        newBricks.push({
          x: 12 + c * (brickW + padding),
          y: startY + r * (brickH + padding),
          w: brickW,
          h: brickH,
          hp: colors[r].hp,
          maxHp: colors[r].hp,
          color: colors[r].hex,
        });
      }
    }
    bricks.current = newBricks;
  }, []);

  const initGame = useCallback(() => {
    paddleWidth.current = BASE_PADDLE_WIDTH;
    paddleX.current = (CANVAS_WIDTH - BASE_PADDLE_WIDTH) / 2;
    balls.current = [
      {
        x: CANVAS_WIDTH / 2,
        y: CANVAS_HEIGHT - 60,
        vx: 3 * (Math.random() > 0.5 ? 1 : -1),
        vy: -4.5,
        radius: 6,
        isFireball: false,
        trail: [],
      },
    ];
    powerUps.current = [];
    particlesRef.current = [];
    ringsRef.current = [];
    shakeRef.current = 0;
    paddleHitFlashRef.current = 0;
    setLives(3);
    setScore(0);
    hasSubmittedScore.current = false;
    spawnBricks();
  }, [spawnBricks]);

  // Main Render & Physics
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
      ctx.save();
      // Micro screen shake
      if (shakeRef.current > 0.15) {
        const sx = (Math.random() - 0.5) * shakeRef.current * 2;
        const sy = (Math.random() - 0.5) * shakeRef.current * 2;
        ctx.translate(sx, sy);
        shakeRef.current *= 0.82;
      } else {
        shakeRef.current = 0;
      }

      // Rich dark radial/linear gradient backdrop
      const bgLin = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      bgLin.addColorStop(0, "#0b1124");
      bgLin.addColorStop(0.5, "#080b18");
      bgLin.addColorStop(1, "#05070f");
      ctx.fillStyle = bgLin;
      ctx.fillRect(-10, -10, CANVAS_WIDTH + 20, CANVAS_HEIGHT + 20);

      const bgRad = ctx.createRadialGradient(
        CANVAS_WIDTH / 2,
        140,
        20,
        CANVAS_WIDTH / 2,
        200,
        320
      );
      bgRad.addColorStop(0, "rgba(56, 189, 248, 0.12)");
      bgRad.addColorStop(0.55, "rgba(139, 92, 246, 0.05)");
      bgRad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = bgRad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Subtle grid texture
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.045)";
      ctx.lineWidth = 1;
      for (let gx = 40; gx < CANVAS_WIDTH; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, CANVAS_HEIGHT);
        ctx.stroke();
      }
      for (let gy = 40; gy < CANVAS_HEIGHT; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(CANVAS_WIDTH, gy);
        ctx.stroke();
      }
      ctx.restore();

      if (gameState === "playing") {
        for (let i = balls.current.length - 1; i >= 0; i--) {
          const ball = balls.current[i];

          // Record motion trail for smooth glowing tail
          if (!ball.trail) ball.trail = [];
          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 14) ball.trail.shift();

          ball.x += ball.vx;
          ball.y += ball.vy;

          if (ball.x - ball.radius <= 0) {
            ball.x = ball.radius;
            ball.vx = Math.abs(ball.vx);
          } else if (ball.x + ball.radius >= CANVAS_WIDTH) {
            ball.x = CANVAS_WIDTH - ball.radius;
            ball.vx = -Math.abs(ball.vx);
          }
          if (ball.y - ball.radius <= 0) {
            ball.y = ball.radius;
            ball.vy = Math.abs(ball.vy);
          }

          const pLeft = paddleX.current;
          const pRight = paddleX.current + paddleWidth.current;
          const pTop = CANVAS_HEIGHT - 35;

          if (
            ball.y + ball.radius >= pTop &&
            ball.y - ball.radius <= pTop + PADDLE_HEIGHT &&
            ball.x >= pLeft - 4 &&
            ball.x <= pRight + 4 &&
            ball.vy > 0
          ) {
            ball.vy = -Math.abs(ball.vy);
            const hitOffset = (ball.x - (pLeft + paddleWidth.current / 2)) / (paddleWidth.current / 2);
            ball.vx = hitOffset * 5.5;
            shakeRef.current = Math.max(shakeRef.current, 2.2);
            paddleHitFlashRef.current = 1;
            ringsRef.current.push({
              x: ball.x,
              y: pTop,
              radius: 4,
              maxRadius: 24,
              color: "#7dd3fc",
              life: 0,
              maxLife: 14,
            });
            audioSystem.playClick();
          }

          for (let bIndex = bricks.current.length - 1; bIndex >= 0; bIndex--) {
            const brick = bricks.current[bIndex];
            if (
              ball.x + ball.radius >= brick.x &&
              ball.x - ball.radius <= brick.x + brick.w &&
              ball.y + ball.radius >= brick.y &&
              ball.y - ball.radius <= brick.y + brick.h
            ) {
              if (!ball.isFireball) {
                ball.vy = -ball.vy;
              }

              brick.hp -= 1;
              playBrickSound(350 + (5 - brick.hp) * 100);
              setScore((s) => s + 15);

              if (brick.hp <= 0) {
                spawnBrickParticles(brick, true);
                shakeRef.current = Math.max(shakeRef.current, 4.2);
                bricks.current.splice(bIndex, 1);

                if (Math.random() < 0.25) {
                  const types: ("multiball" | "wide" | "fireball")[] = ["multiball", "wide", "fireball"];
                  powerUps.current.push({
                    x: brick.x + brick.w / 2,
                    y: brick.y + brick.h / 2,
                    type: types[Math.floor(Math.random() * types.length)],
                    vy: 2.2,
                  });
                }
              } else {
                spawnBrickParticles(brick, false);
                shakeRef.current = Math.max(shakeRef.current, 2.0);
              }
              break;
            }
          }

          if (ball.y - ball.radius > CANVAS_HEIGHT) {
            balls.current.splice(i, 1);
          }
        }

        if (balls.current.length === 0) {
          setLives((l) => {
            const nextLives = l - 1;
            if (nextLives <= 0) {
              audioSystem.playGameOver();
              setGameState("gameover");
            } else {
              balls.current = [
                {
                  x: CANVAS_WIDTH / 2,
                  y: CANVAS_HEIGHT - 60,
                  vx: 3 * (Math.random() > 0.5 ? 1 : -1),
                  vy: -4.5,
                  radius: 6,
                  isFireball: false,
                  trail: [],
                },
              ];
            }
            return nextLives;
          });
        }

        if (bricks.current.length === 0) {
          triggerConfetti();
          setScore((s) => s + 200);
          spawnBricks();
        }

        for (let pIdx = powerUps.current.length - 1; pIdx >= 0; pIdx--) {
          const p = powerUps.current[pIdx];
          p.y += p.vy;

          const pLeft = paddleX.current;
          const pRight = paddleX.current + paddleWidth.current;
          const pTop = CANVAS_HEIGHT - 35;

          if (p.y >= pTop && p.y <= pTop + PADDLE_HEIGHT + 10 && p.x >= pLeft && p.x <= pRight) {
            audioSystem.playCoin();
            if (p.type === "multiball" && balls.current[0]) {
              const base = balls.current[0];
              balls.current.push(
                { ...base, vx: -3.5, vy: -4, trail: [] },
                { ...base, vx: 3.5, vy: -4, trail: [] }
              );
            } else if (p.type === "wide") {
              paddleWidth.current = Math.min(130, paddleWidth.current + 25);
              setTimeout(() => {
                paddleWidth.current = BASE_PADDLE_WIDTH;
              }, 8000);
            } else if (p.type === "fireball") {
              balls.current.forEach((b) => (b.isFireball = true));
              setTimeout(() => {
                balls.current.forEach((b) => (b.isFireball = false));
              }, 6000);
            }
            powerUps.current.splice(pIdx, 1);
            continue;
          }

          if (p.y > CANVAS_HEIGHT + 20) {
            powerUps.current.splice(pIdx, 1);
          }
        }
      }

      // Draw Glossy Beveled Gradient Bricks with Cracks / Opacity Feedback on Multi-Hit
      bricks.current.forEach((brick) => {
        const maxHp = brick.maxHp ?? Math.max(1, brick.hp);
        const damageRatio = 1 - brick.hp / maxHp; // 0 = pristine, >0 = damaged
        const brickAlpha = maxHp > 1 ? 1 - damageRatio * 0.25 : 1;

        ctx.save();
        ctx.globalAlpha = brickAlpha;

        // Soft colored outer glow
        ctx.shadowColor = brick.color;
        ctx.shadowBlur = 10;

        const grad = ctx.createLinearGradient(brick.x, brick.y, brick.x, brick.y + brick.h);
        grad.addColorStop(0, shadeHex(brick.color, 32));
        grad.addColorStop(0.5, brick.color);
        grad.addColorStop(1, shadeHex(brick.color, -30));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(brick.x, brick.y, brick.w, brick.h, 5);
        ctx.fill();

        // Crisp bevel rim & bottom inner shadow
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Top gloss highlight strip
        ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
        ctx.beginPath();
        ctx.roundRect(brick.x + 2, brick.y + 1.5, brick.w - 4, 4, 2);
        ctx.fill();

        // Bottom inner shadow bar
        ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
        ctx.fillRect(brick.x + 2, brick.y + brick.h - 3, brick.w - 4, 2);

        // Multi-hit cracks overlay
        if (brick.hp < maxHp) {
          ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(brick.x + brick.w * 0.28, brick.y);
          ctx.lineTo(brick.x + brick.w * 0.42, brick.y + brick.h * 0.48);
          ctx.lineTo(brick.x + brick.w * 0.34, brick.y + brick.h);
          if (maxHp - brick.hp >= 2) {
            ctx.moveTo(brick.x + brick.w * 0.68, brick.y);
            ctx.lineTo(brick.x + brick.w * 0.56, brick.y + brick.h * 0.55);
            ctx.lineTo(brick.x + brick.w * 0.74, brick.y + brick.h);
            ctx.moveTo(brick.x + brick.w * 0.42, brick.y + brick.h * 0.48);
            ctx.lineTo(brick.x + brick.w * 0.56, brick.y + brick.h * 0.55);
          }
          ctx.stroke();

          ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(brick.x + brick.w * 0.28 + 1, brick.y + 1);
          ctx.lineTo(brick.x + brick.w * 0.42 + 1, brick.y + brick.h * 0.48);
          ctx.stroke();
        }

        ctx.restore();
      });

      // Draw Impact Rings
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const ring = ringsRef.current[i];
        ring.life += 1;
        const t = ring.life / ring.maxLife;
        if (t >= 1) {
          ringsRef.current.splice(i, 1);
          continue;
        }
        const currR = ring.radius + (ring.maxRadius - ring.radius) * (1 - Math.pow(1 - t, 3));
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.8;
        ctx.strokeStyle = ring.color;
        ctx.shadowColor = ring.color;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2.2 * (1 - t) + 0.6;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, currR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Brick-Shatter Chip Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.life += 1;
        if (pt.life >= pt.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.16;
        pt.angle += pt.vAngle;
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.angle);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 6;
        ctx.fillRect(-pt.w / 2, -pt.h / 2, pt.w, pt.h);
        ctx.restore();
      }

      // Draw Shiny Gradient Paddle with Soft Rim Highlight
      const pLeft = paddleX.current;
      const pTop = CANVAS_HEIGHT - 35;
      const pW = paddleWidth.current;
      const hitGlow = paddleHitFlashRef.current;
      if (hitGlow > 0.01) paddleHitFlashRef.current *= 0.84;
      else paddleHitFlashRef.current = 0;

      ctx.save();
      ctx.shadowColor = hitGlow > 0.2 ? "#bae6fd" : "#38bdf8";
      ctx.shadowBlur = 14 + hitGlow * 14;

      const isWide = pW > BASE_PADDLE_WIDTH + 5;
      const padGrad = ctx.createLinearGradient(pLeft, pTop, pLeft, pTop + PADDLE_HEIGHT);
      if (isWide) {
        padGrad.addColorStop(0, "#a7f3d0");
        padGrad.addColorStop(0.45, "#10b981");
        padGrad.addColorStop(1, "#047857");
      } else {
        padGrad.addColorStop(0, "#e0f2fe");
        padGrad.addColorStop(0.42, "#38bdf8");
        padGrad.addColorStop(1, "#0369a1");
      }
      ctx.fillStyle = padGrad;
      ctx.beginPath();
      ctx.roundRect(pLeft, pTop, pW, PADDLE_HEIGHT, 6);
      ctx.fill();

      // Soft rim outline
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Top glossy highlight strip
      ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
      ctx.beginPath();
      ctx.roundRect(pLeft + 6, pTop + 1.5, pW - 12, 3, 2);
      ctx.fill();
      ctx.restore();

      // Draw Smooth Glowing Ball Motion Trails + Balls
      balls.current.forEach((ball) => {
        const trail = ball.trail ?? [];
        for (let tIdx = 0; tIdx < trail.length; tIdx++) {
          const pt = trail[tIdx];
          const progress = (tIdx + 1) / trail.length;
          const r = ball.radius * (0.28 + progress * 0.66);
          ctx.save();
          ctx.globalAlpha = progress * (ball.isFireball ? 0.52 : 0.34);
          ctx.fillStyle = ball.isFireball ? "#f97316" : "#7dd3fc";
          ctx.shadowColor = ball.isFireball ? "#ef4444" : "#38bdf8";
          ctx.shadowBlur = ball.isFireball ? 12 : 8;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.shadowColor = ball.isFireball ? "#ef4444" : "#7dd3fc";
        ctx.shadowBlur = 16;
        const bGrad = ctx.createRadialGradient(
          ball.x - 2,
          ball.y - 2,
          1,
          ball.x,
          ball.y,
          ball.radius
        );
        if (ball.isFireball) {
          bGrad.addColorStop(0, "#fef08a");
          bGrad.addColorStop(0.5, "#f97316");
          bGrad.addColorStop(1, "#dc2626");
        } else {
          bGrad.addColorStop(0, "#ffffff");
          bGrad.addColorStop(0.65, "#e0f2fe");
          bGrad.addColorStop(1, "#38bdf8");
        }
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw Glossy Power-ups with JetBrains Mono badges
      powerUps.current.forEach((p) => {
        const pColor = p.type === "fireball" ? "#ef4444" : p.type === "wide" ? "#10b981" : "#3b82f6";
        const pLabel = p.type === "fireball" ? "F" : p.type === "wide" ? "W" : "M";
        ctx.save();
        ctx.shadowColor = pColor;
        ctx.shadowBlur = 14;
        const pGrad = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, 9);
        pGrad.addColorStop(0, "#ffffff");
        pGrad.addColorStop(0.45, pColor);
        pGrad.addColorStop(1, shadeHex(pColor, -35));
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.font = "800 9px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(pLabel, p.x, p.y + 0.5);
        ctx.restore();
      });

      // Subtle dark radial vignette around canvas edges
      const vignette = ctx.createRadialGradient(
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        CANVAS_WIDTH * 0.36,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        CANVAS_HEIGHT * 0.68
      );
      vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
      vignette.addColorStop(1, "rgba(2, 4, 12, 0.52)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.restore();
      animFrameId.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [gameState, playBrickSound, spawnBricks, spawnBrickParticles]);

  // Touch and Mouse Paddle Movement
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const scale = CANVAS_WIDTH / rect.width;
    const x = clientX * scale - paddleWidth.current / 2;
    paddleX.current = Math.max(0, Math.min(CANVAS_WIDTH - paddleWidth.current, x));
  };

  // Submit High Score to Supabase
  useEffect(() => {
    if (gameState === "gameover" && score > 0 && nickname.trim() && !hasSubmittedScore.current) {
      hasSubmittedScore.current = true;

      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem("brick_breaker_highscore", score.toString());
        triggerConfetti();
      }

      const submit = async () => {
        try {
          await supabase.from("game_scores").insert({
            nickname: nickname.trim().substring(0, 40),
            game_name: "brick_breaker_v1",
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
          "radial-gradient(circle at 50% 15%, rgba(56, 189, 248, 0.14), transparent 46%), linear-gradient(170deg, #090e1f 0%, #070a16 55%, #04060d 100%)",
        fontFamily: "'Outfit', sans-serif",
      }}
    >
      {/* Top Header Navbar */}
      <div className="w-full px-3 py-2 flex items-center justify-between shrink-0 bg-[#0b1022]/80 backdrop-blur-md border-b border-sky-200/10 z-20">
        <Link
          to="/game"
          className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors py-1.5 px-3 rounded-xl bg-white/5 border border-white/10"
        >
          <ArrowLeft className="w-4 h-4" />
          Game Zone
        </Link>

        {/* Live HUD: Lives & Score */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {[...Array(3)].map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 transition-all ${
                  i < lives
                    ? "text-rose-500 fill-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.6)]"
                    : "text-slate-700"
                }`}
              />
            ))}
          </div>

          <div className="px-3 py-1 rounded-xl bg-[#070a17]/90 border border-amber-400/25 shadow-[0_0_16px_rgba(251,191,36,0.12)]">
            <span
              className="text-sm font-black text-amber-300 tabular-nums"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              {score} PTS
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
            {isFullscreen ? <Minimize className="w-4 h-4 text-amber-400" /> : <Maximize className="w-4 h-4" />}
          </button>
          <GameLeaderboard gameName="brick_breaker_v1" />
        </div>
      </div>

      {/* Main Full-Height Play Area */}
      <div
        className="flex-1 w-full min-h-0 relative flex items-center justify-center p-2 sm:p-4 overflow-hidden"
        onPointerMove={handlePointerMove}
      >
        <div
          className="relative w-full h-full max-w-[440px] max-h-[620px] rounded-3xl overflow-hidden flex items-center justify-center"
          style={{
            border: "1.5px solid rgba(125, 211, 252, 0.2)",
            boxShadow:
              "0 28px 70px rgba(0, 0, 0, 0.72), 0 0 42px rgba(56, 189, 248, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
            background: "#070a16",
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-full object-contain block cursor-ew-resize"
          />

          {/* Game Over Screen */}
          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-[#050814]/85 backdrop-blur-md flex flex-col items-center justify-center p-6 z-30">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-xs text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center mx-auto mb-4 shadow-[0_0_24px_rgba(251,191,36,0.2)]">
                  <Zap className="w-8 h-8" />
                </div>

                <h2
                  className="text-2xl font-black text-white mb-1 tracking-tight"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Ball Dropped!
                </h2>
                <p className="text-sm text-slate-400 mb-6">Keep rebounding the ball with the paddle</p>

                <div className="bg-[#0d1326] border border-sky-200/15 rounded-2xl p-4 mb-6 shadow-inner">
                  <div className="flex justify-between items-center mb-2 pb-2 border-b border-white/10">
                    <span className="text-sm font-semibold text-slate-400">Total Score</span>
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
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-base shadow-xl shadow-amber-500/25 hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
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
          gameTitle="Brick Breaker"
          onStart={handleStartGame}
        />
      )}
    </div>
  );
}
