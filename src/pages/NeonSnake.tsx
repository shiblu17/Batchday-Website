import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import GameLeaderboard from "@/components/GameLeaderboard";
import GameLoginModal from "@/components/GameLoginModal";
import { audioSystem } from "@/utils/audio";
import { triggerConfetti } from "@/utils/confetti";
import { ArrowLeft, RotateCcw, Trophy, Volume2, VolumeX, Sparkles, ArrowUp, ArrowDown, ArrowLeft as ArrowLeftIcon, ArrowRight, Maximize, Minimize } from "lucide-react";

interface Point {
  x: number;
  y: number;
}

interface BonusFood extends Point {
  timer: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface RingEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const GRID_SIZE = 20;
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 440;
const COLS = Math.floor(CANVAS_WIDTH / GRID_SIZE);
const ROWS = Math.floor(CANVAS_HEIGHT / GRID_SIZE);

export default function NeonSnake() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [nickname, setNickname] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameInterval = useRef<NodeJS.Timeout>();
  const hasSubmittedScore = useRef(false);

  // Snake State Refs
  const snake = useRef<Point[]>([
    { x: 10, y: 11 },
    { x: 10, y: 12 },
    { x: 10, y: 13 },
  ]);
  const direction = useRef<Point>({ x: 0, y: -1 });
  const nextDirection = useRef<Point>({ x: 0, y: -1 });
  const food = useRef<Point>({ x: 10, y: 5 });
  const bonusFood = useRef<BonusFood | null>(null);
  const speed = useRef(110); // ms per tick

  // Visual Juice Refs
  const particles = useRef<Particle[]>([]);
  const rings = useRef<RingEffect[]>([]);
  const floatingTexts = useRef<FloatingText[]>([]);
  const shakeIntensity = useRef(0);
  const animTime = useRef(0);

  const spawnBurst = useCallback((x: number, y: number, color: string, count: number, speedScale = 1) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = (1.4 + Math.random() * 2.8) * speedScale;
      particles.current.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0,
        maxLife: 22 + Math.floor(Math.random() * 16),
        size: 1.8 + Math.random() * 2.8,
        color,
      });
    }
    rings.current.push({
      x,
      y,
      radius: 4,
      maxRadius: 34 * speedScale,
      life: 0,
      maxLife: 26,
      color,
    });
  }, []);

  // Touch Swipe coordinates
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("neon_snake_highscore");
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

  const spawnFood = useCallback(() => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * COLS),
        y: Math.floor(Math.random() * ROWS),
      };
      const onSnake = snake.current.some((seg) => seg.x === newFood.x && seg.y === newFood.y);
      if (!onSnake) break;
    }
    food.current = newFood;

    // Chance to spawn bonus food (every ~4-5 regular foods)
    if (Math.random() < 0.28 && !bonusFood.current) {
      let bFood: Point;
      while (true) {
        bFood = {
          x: Math.floor(Math.random() * COLS),
          y: Math.floor(Math.random() * ROWS),
        };
        const onSnake = snake.current.some((seg) => seg.x === bFood.x && seg.y === bFood.y);
        const onRegular = bFood.x === newFood.x && bFood.y === newFood.y;
        if (!onSnake && !onRegular) break;
      }
      bonusFood.current = { ...bFood, timer: 60 };
    }
  }, []);

  const initGame = useCallback(() => {
    snake.current = [
      { x: 10, y: 11 },
      { x: 10, y: 12 },
      { x: 10, y: 13 },
    ];
    direction.current = { x: 0, y: -1 };
    nextDirection.current = { x: 0, y: -1 };
    bonusFood.current = null;
    speed.current = 110;
    particles.current = [];
    rings.current = [];
    floatingTexts.current = [];
    shakeIntensity.current = 0;
    setScore(0);
    hasSubmittedScore.current = false;
    spawnFood();
  }, [spawnFood]);

  const changeDirection = useCallback((newDir: Point) => {
    if (newDir.x !== 0 && direction.current.x === -newDir.x) return;
    if (newDir.y !== 0 && direction.current.y === -newDir.y) return;
    nextDirection.current = newDir;
  }, []);

  // Tick logic
  const gameTick = useCallback(() => {
    direction.current = nextDirection.current;
    const head = {
      x: snake.current[0].x + direction.current.x,
      y: snake.current[0].y + direction.current.y,
    };

    // Wall collision
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
      const cx = snake.current[0].x * GRID_SIZE + GRID_SIZE / 2;
      const cy = snake.current[0].y * GRID_SIZE + GRID_SIZE / 2;
      spawnBurst(cx, cy, "#f43f5e", 22, 1.35);
      shakeIntensity.current = 10;
      audioSystem.playGameOver();
      setGameState("gameover");
      return;
    }

    // Self collision
    if (snake.current.some((seg) => seg.x === head.x && seg.y === head.y)) {
      const cx = head.x * GRID_SIZE + GRID_SIZE / 2;
      const cy = head.y * GRID_SIZE + GRID_SIZE / 2;
      spawnBurst(cx, cy, "#38bdf8", 22, 1.35);
      shakeIntensity.current = 10;
      audioSystem.playGameOver();
      setGameState("gameover");
      return;
    }

    // Move forward
    const newSnake = [head, ...snake.current];

    // Check regular food
    if (head.x === food.current.x && head.y === food.current.y) {
      const fx = food.current.x * GRID_SIZE + GRID_SIZE / 2;
      const fy = food.current.y * GRID_SIZE + GRID_SIZE / 2;
      spawnBurst(fx, fy, "#fb7185", 14, 1);
      floatingTexts.current.push({ x: fx, y: fy - 6, text: "+10", color: "#fda4af", life: 0, maxLife: 34 });
      shakeIntensity.current = Math.max(shakeIntensity.current, 3.5);
      audioSystem.playCoin();
      setScore((s) => s + 10);
      speed.current = Math.max(65, speed.current - 1.5);
      spawnFood();
    }
    // Check bonus food
    else if (bonusFood.current && head.x === bonusFood.current.x && head.y === bonusFood.current.y) {
      const bx = bonusFood.current.x * GRID_SIZE + GRID_SIZE / 2;
      const by = bonusFood.current.y * GRID_SIZE + GRID_SIZE / 2;
      spawnBurst(bx, by, "#facc15", 20, 1.25);
      floatingTexts.current.push({ x: bx, y: by - 6, text: "+50", color: "#fde047", life: 0, maxLife: 40 });
      shakeIntensity.current = Math.max(shakeIntensity.current, 5.5);
      audioSystem.playJump();
      setScore((s) => s + 50);
      bonusFood.current = null;
    } else {
      newSnake.pop();
    }

    // Tick bonus food timer
    if (bonusFood.current) {
      bonusFood.current.timer -= 1;
      if (bonusFood.current.timer <= 0) bonusFood.current = null;
    }

    snake.current = newSnake;
  }, [spawnFood, spawnBurst]);

  // Game Loop interval
  useEffect(() => {
    if (gameState === "playing") {
      gameInterval.current = setInterval(gameTick, speed.current);
    }
    return () => {
      if (gameInterval.current) clearInterval(gameInterval.current);
    };
  }, [gameState, gameTick]);

  // Render Canvas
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

    let animId: number;

    const render = () => {
      animTime.current += 1;
      const t = animTime.current;

      ctx.save();
      if (shakeIntensity.current > 0.1) {
        const sxOff = (Math.random() - 0.5) * shakeIntensity.current * 2;
        const syOff = (Math.random() - 0.5) * shakeIntensity.current * 2;
        ctx.translate(sxOff, syOff);
        shakeIntensity.current *= 0.84;
      } else {
        shakeIntensity.current = 0;
      }

      // Deep dark radial gradient backdrop
      const bgGrad = ctx.createRadialGradient(
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.45,
        24,
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.5,
        CANVAS_HEIGHT * 0.72
      );
      bgGrad.addColorStop(0, "#0e1a2e");
      bgGrad.addColorStop(0.55, "#070c18");
      bgGrad.addColorStop(1, "#02040a");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-16, -16, CANVAS_WIDTH + 32, CANVAS_HEIGHT + 32);

      // Crisp subtle arcade grid
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1;
      for (let x = 0; x <= CANVAS_WIDTH; x += GRID_SIZE) {
        const isMajor = (x / GRID_SIZE) % 4 === 0;
        ctx.strokeStyle = isMajor ? "rgba(56, 189, 248, 0.085)" : "rgba(34, 211, 238, 0.032)";
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, CANVAS_HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y <= CANVAS_HEIGHT; y += GRID_SIZE) {
        const isMajor = (y / GRID_SIZE) % 4 === 0;
        ctx.strokeStyle = isMajor ? "rgba(56, 189, 248, 0.085)" : "rgba(34, 211, 238, 0.032)";
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(CANVAS_WIDTH, y + 0.5);
        ctx.stroke();
      }

      // Subtle intersection dots on major grid lines
      ctx.fillStyle = "rgba(125, 211, 252, 0.14)";
      for (let x = GRID_SIZE * 4; x < CANVAS_WIDTH; x += GRID_SIZE * 4) {
        for (let y = GRID_SIZE * 4; y < CANVAS_HEIGHT; y += GRID_SIZE * 4) {
          ctx.fillRect(x - 0.5, y - 0.5, 2, 2);
        }
      }

      // Pulsing glowing food orb
      const fx = food.current.x * GRID_SIZE + GRID_SIZE / 2;
      const fy = food.current.y * GRID_SIZE + GRID_SIZE / 2;
      const foodPulse = 0.5 + 0.5 * Math.sin(t * 0.11);

      const foodHalo = ctx.createRadialGradient(fx, fy, 2, fx, fy, 22 + foodPulse * 8);
      foodHalo.addColorStop(0, "rgba(251, 113, 133, 0.55)");
      foodHalo.addColorStop(0.5, "rgba(244, 63, 94, 0.18)");
      foodHalo.addColorStop(1, "rgba(244, 63, 94, 0)");
      ctx.fillStyle = foodHalo;
      ctx.beginPath();
      ctx.arc(fx, fy, 22 + foodPulse * 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(253, 164, 175, ${0.42 - foodPulse * 0.28})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(fx, fy, GRID_SIZE * 0.48 + foodPulse * 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowColor = "#f43f5e";
      ctx.shadowBlur = 14 + foodPulse * 8;
      const orbGrad = ctx.createRadialGradient(fx - 2.5, fy - 2.5, 1, fx, fy, GRID_SIZE / 2 - 2);
      orbGrad.addColorStop(0, "#ffe4e6");
      orbGrad.addColorStop(0.45, "#fb7185");
      orbGrad.addColorStop(1, "#be123c");
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(fx, fy, GRID_SIZE / 2 - 2 + foodPulse * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Specular highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(fx - 2.5, fy - 2.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Bonus Food
      if (bonusFood.current) {
        const bx = bonusFood.current.x * GRID_SIZE + GRID_SIZE / 2;
        const by = bonusFood.current.y * GRID_SIZE + GRID_SIZE / 2;
        const bPulse = 0.5 + 0.5 * Math.sin(t * 0.16);
        const timerRatio = Math.max(0, bonusFood.current.timer / 60);

        const bHalo = ctx.createRadialGradient(bx, by, 2, bx, by, 26 + bPulse * 6);
        bHalo.addColorStop(0, "rgba(250, 204, 21, 0.55)");
        bHalo.addColorStop(1, "rgba(250, 204, 21, 0)");
        ctx.fillStyle = bHalo;
        ctx.beginPath();
        ctx.arc(bx, by, 26 + bPulse * 6, 0, Math.PI * 2);
        ctx.fill();

        // Timer ring
        ctx.strokeStyle = "rgba(253, 224, 71, 0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, GRID_SIZE / 2 + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * timerRatio);
        ctx.stroke();

        ctx.shadowColor = "#eab308";
        ctx.shadowBlur = 18;
        const bGrad = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, GRID_SIZE / 2 - 1);
        bGrad.addColorStop(0, "#fef9c3");
        bGrad.addColorStop(0.5, "#facc15");
        bGrad.addColorStop(1, "#ca8a04");
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(bx, by, GRID_SIZE / 2 - 1 + bPulse * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(bx - 2, by - 2, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Smooth gradient snake body (draw tail to head so head sits cleanly on top)
      const totalSegs = snake.current.length;
      for (let index = totalSegs - 1; index >= 0; index--) {
        const seg = snake.current[index];
        const nextSeg = index > 0 ? snake.current[index - 1] : null;
        const sx = seg.x * GRID_SIZE;
        const sy = seg.y * GRID_SIZE;
        const cx = sx + GRID_SIZE / 2;
        const cy = sy + GRID_SIZE / 2;
        const isHead = index === 0;
        const progress = totalSegs > 1 ? index / (totalSegs - 1) : 0; // 0 = head, 1 = tail

        // Bright cyan head -> rich deep teal/indigo tail
        const hue = 192 + progress * 38;
        const sat = 94 - progress * 16;
        const light = 64 - progress * 26;
        const inset = isHead ? 0.5 : 1.2 + progress * 2.1;
        const segSize = GRID_SIZE - inset * 2;
        const radius = isHead ? 7 : Math.max(3, 6 - progress * 2);

        // Connector bridge to previous segment for seamless fluid body
        if (nextSeg && Math.abs(nextSeg.x - seg.x) + Math.abs(nextSeg.y - seg.y) === 1) {
          const midX = (seg.x + nextSeg.x) * GRID_SIZE / 2 + GRID_SIZE / 2;
          const midY = (seg.y + nextSeg.y) * GRID_SIZE / 2 + GRID_SIZE / 2;
          ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.roundRect(midX - segSize * 0.42, midY - segSize * 0.42, segSize * 0.84, segSize * 0.84, 3);
          ctx.fill();
        }

        ctx.shadowColor = isHead ? "#38bdf8" : `hsla(${hue}, 90%, 55%, 0.65)`;
        ctx.shadowBlur = isHead ? 18 : Math.max(3, 10 - progress * 6);

        if (isHead) {
          const headGrad = ctx.createRadialGradient(cx - 2.5, cy - 2.5, 1, cx, cy, GRID_SIZE * 0.65);
          headGrad.addColorStop(0, "#bae6fd");
          headGrad.addColorStop(0.5, "#38bdf8");
          headGrad.addColorStop(1, "#0284c7");
          ctx.fillStyle = headGrad;
        } else {
          ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
        }

        ctx.beginPath();
        ctx.roundRect(sx + inset, sy + inset, segSize, segSize, radius);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Subtle inner glossy highlight on head and upper body
        if (progress < 0.7) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(1 - progress) * (isHead ? 0.35 : 0.16)})`;
          ctx.beginPath();
          ctx.roundRect(sx + inset + 2, sy + inset + 1.5, segSize - 4, segSize * 0.34, 2);
          ctx.fill();
        }

        // Directional eyes on the head
        if (isHead) {
          const dx = direction.current.x;
          const dy = direction.current.y;
          const perpX = -dy;
          const perpY = dx;
          const eyeForward = 4.2;
          const eyeSpread = 4.3;

          const e1x = cx + dx * eyeForward + perpX * eyeSpread;
          const e1y = cy + dy * eyeForward + perpY * eyeSpread;
          const e2x = cx + dx * eyeForward - perpX * eyeSpread;
          const e2y = cy + dy * eyeForward - perpY * eyeSpread;

          // Sclera
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.arc(e1x, e1y, 2.7, 0, Math.PI * 2);
          ctx.arc(e2x, e2y, 2.7, 0, Math.PI * 2);
          ctx.fill();

          // Pupils looking forward
          ctx.fillStyle = "#082f49";
          ctx.beginPath();
          ctx.arc(e1x + dx * 0.9, e1y + dy * 0.9, 1.4, 0, Math.PI * 2);
          ctx.arc(e2x + dx * 0.9, e2y + dy * 0.9, 1.4, 0, Math.PI * 2);
          ctx.fill();

          // Eye glint
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(e1x - 0.6, e1y - 0.6, 0.7, 0, Math.PI * 2);
          ctx.arc(e2x - 0.6, e2y - 0.6, 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Expanding rings
      for (let i = rings.current.length - 1; i >= 0; i--) {
        const r = rings.current[i];
        r.life += 1;
        if (r.life >= r.maxLife) {
          rings.current.splice(i, 1);
          continue;
        }
        const p = r.life / r.maxLife;
        const radius = r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - p, 3));
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.lineWidth = Math.max(0.8, 3 * (1 - p));
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Spark particles
      for (let i = particles.current.length - 1; i >= 0; i--) {
        const pt = particles.current[i];
        pt.life += 1;
        if (pt.life >= pt.maxLife) {
          particles.current.splice(i, 1);
          continue;
        }
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.globalAlpha = alpha;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 8;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // Floating score pops
      ctx.textAlign = "center";
      ctx.font = "700 13px 'JetBrains Mono', monospace";
      for (let i = floatingTexts.current.length - 1; i >= 0; i--) {
        const ft = floatingTexts.current[i];
        ft.life += 1;
        if (ft.life >= ft.maxLife) {
          floatingTexts.current.splice(i, 1);
          continue;
        }
        const p = ft.life / ft.maxLife;
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y - p * 22);
      }
      ctx.globalAlpha = 1;

      // Soft outer vignette
      const vig = ctx.createRadialGradient(
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        CANVAS_WIDTH * 0.34,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        CANVAS_HEIGHT * 0.68
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(2, 6, 18, 0.58)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, []);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT") return;

      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
          e.preventDefault();
          changeDirection({ x: 0, y: -1 });
          break;
        case "ArrowDown":
        case "s":
        case "S":
          e.preventDefault();
          changeDirection({ x: 0, y: 1 });
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          e.preventDefault();
          changeDirection({ x: -1, y: 0 });
          break;
        case "ArrowRight":
        case "d":
        case "D":
          e.preventDefault();
          changeDirection({ x: 1, y: 0 });
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [changeDirection]);

  // Touch Swipe Support
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (Math.max(absX, absY) > 20) {
      if (absX > absY) {
        changeDirection(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
      } else {
        changeDirection(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
      }
    }
    touchStart.current = null;
  };

  // Submit High Score to Supabase
  useEffect(() => {
    if (gameState === "gameover" && score > 0 && nickname.trim() && !hasSubmittedScore.current) {
      hasSubmittedScore.current = true;

      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem("neon_snake_highscore", score.toString());
        triggerConfetti();
      }

      const submit = async () => {
        try {
          await supabase.from("game_scores").insert({
            nickname: nickname.trim().substring(0, 40),
            game_name: "snake_v1",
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
    <div className="fixed inset-0 w-full h-[100dvh] bg-slate-950 text-white flex flex-col overflow-hidden select-none z-50">
      {/* Top Header Navbar */}
      <div className="w-full px-3 py-2 flex items-center justify-between shrink-0 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 z-20">
        <Link
          to="/game"
          className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-400 hover:text-white transition-colors py-1.5 px-3 rounded-xl bg-slate-800/80 border border-slate-700/60"
        >
          <ArrowLeft className="w-4 h-4" />
          Game Zone
        </Link>

        {/* Live Score Counter in Top Header */}
        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400 font-['Outfit',sans-serif]">Score:</span>
            <span className="text-base font-black text-cyan-400 font-['JetBrains_Mono',monospace]">{score}</span>
          </div>
          <div className="hidden xs:flex px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800 items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-bold text-amber-400 font-['JetBrains_Mono',monospace]">{highScore}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleSound}
            className="p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-slate-400 hover:text-white transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-slate-400 hover:text-white transition-colors"
            title="Fullscreen"
          >
            {isFullscreen ? <Minimize className="w-4 h-4 text-cyan-400" /> : <Maximize className="w-4 h-4" />}
          </button>
          <GameLeaderboard gameName="snake_v1" />
        </div>
      </div>

      {/* Main Full-Height Play Area */}
      <div className="flex-1 w-full min-h-0 relative flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        <div
          className="relative w-full h-full max-w-[480px] max-h-[500px] rounded-3xl overflow-hidden shadow-2xl border-2 border-cyan-900/50 bg-slate-900 flex items-center justify-center"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-full object-contain block"
          />

          {/* Game Over Screen */}
          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 z-30">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-xs text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-cyan-500/10">
                  <Sparkles className="w-8 h-8" />
                </div>

                <h2 className="text-2xl font-black font-['Outfit',sans-serif] text-white mb-1">Crashed!</h2>
                <p className="text-sm text-slate-400 mb-6 font-['Outfit',sans-serif]">Sharpen those reflexes</p>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-6 shadow-inner">
                  <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-800/80">
                    <span className="text-sm font-semibold text-slate-400 font-['Outfit',sans-serif]">Current Score</span>
                    <span className="text-2xl font-black text-white font-['JetBrains_Mono',monospace]">{score}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-slate-400 flex items-center gap-1.5 font-['Outfit',sans-serif]">
                      <Trophy className="w-4 h-4 text-amber-400" />
                      High Score
                    </span>
                    <span className="text-xl font-black text-amber-400 font-['JetBrains_Mono',monospace]">{Math.max(score, highScore)}</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setGameState("playing");
                    initGame();
                    audioSystem.playClick();
                  }}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-base shadow-xl shadow-cyan-500/25 hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  Play Again
                </button>
              </motion.div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Virtual D-Pad - Bottom Fixed */}
      <div className="w-full max-w-[280px] mx-auto grid grid-cols-3 gap-1.5 shrink-0 px-2 pb-3 pt-1 z-20">
        <div />
        <button
          onClick={() => changeDirection({ x: 0, y: -1 })}
          className="h-11 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 active:bg-cyan-500/20 active:text-cyan-400 active:border-cyan-500/50 flex items-center justify-center shadow-md active:scale-95 transition-all"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />

        <button
          onClick={() => changeDirection({ x: -1, y: 0 })}
          className="h-11 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 active:bg-cyan-500/20 active:text-cyan-400 active:border-cyan-500/50 flex items-center justify-center shadow-md active:scale-95 transition-all"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <button
          onClick={() => changeDirection({ x: 0, y: 1 })}
          className="h-11 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 active:bg-cyan-500/20 active:text-cyan-400 active:border-cyan-500/50 flex items-center justify-center shadow-md active:scale-95 transition-all"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
        <button
          onClick={() => changeDirection({ x: 1, y: 0 })}
          className="h-11 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 active:bg-cyan-500/20 active:text-cyan-400 active:border-cyan-500/50 flex items-center justify-center shadow-md active:scale-95 transition-all"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Start Game Modal - Outside Any Sub-container */}
      {gameState === "start" && (
        <GameLoginModal
          gameTitle="Neon Snake"
          onStart={handleStartGame}
        />
      )}
    </div>
  );
}
