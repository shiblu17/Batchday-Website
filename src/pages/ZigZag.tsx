import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import GameLeaderboard from "@/components/GameLeaderboard";
import GameLoginModal from "@/components/GameLoginModal";
import { audioSystem } from "@/utils/audio";
import { triggerConfetti } from "@/utils/confetti";
import { ArrowLeft, RotateCcw, Trophy, Volume2, VolumeX, Sparkles, Navigation, Maximize, Minimize } from "lucide-react";

interface PathBlock {
  x: number;
  y: number;
  hasCrystal: boolean;
}

interface TrailPoint {
  x: number;
  y: number;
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

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;
const BLOCK_SIZE = 36;
const BALL_RADIUS = 9;
const SPEED = 3.6;

export default function ZigZag() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [nickname, setNickname] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameId = useRef<number>();
  const hasSubmittedScore = useRef(false);

  // Engine Refs
  const ballX = useRef(CANVAS_WIDTH / 2);
  const ballY = useRef(CANVAS_HEIGHT / 2);
  const ballDirection = useRef<"right" | "left">("right"); // right (+x, -y) or left (-x, -y) in isometric
  const cameraY = useRef(0);
  const pathBlocks = useRef<PathBlock[]>([]);
  const isFalling = useRef(false);
  const fallVy = useRef(0);

  // Visual Juice Refs
  const scoreRef = useRef(0);
  const trail = useRef<TrailPoint[]>([]);
  const particles = useRef<Particle[]>([]);
  const rings = useRef<RingEffect[]>([]);
  const floatingTexts = useRef<FloatingText[]>([]);
  const shakeIntensity = useRef(0);
  const animTime = useRef(0);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const spawnBurst = useCallback((x: number, y: number, color: string, count: number, speedScale = 1, withRing = true) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = (1.2 + Math.random() * 2.6) * speedScale;
      particles.current.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0,
        maxLife: 20 + Math.floor(Math.random() * 14),
        size: 1.6 + Math.random() * 2.6,
        color,
      });
    }
    if (withRing) {
      rings.current.push({
        x,
        y,
        radius: 5,
        maxRadius: 32 * speedScale,
        life: 0,
        maxLife: 24,
        color,
      });
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("zigzag_highscore");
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

  const spawnInitialPath = useCallback(() => {
    const blocks: PathBlock[] = [];
    let curX = CANVAS_WIDTH / 2;
    let curY = CANVAS_HEIGHT / 2 + 100;

    // Start with 5 straight blocks
    for (let i = 0; i < 5; i++) {
      curY -= BLOCK_SIZE;
      blocks.push({ x: curX, y: curY, hasCrystal: false });
    }

    // Generate 50 random zigzag blocks
    for (let i = 0; i < 50; i++) {
      const goRight = Math.random() > 0.5;
      if (goRight) {
        curX += BLOCK_SIZE;
      } else {
        curX -= BLOCK_SIZE;
      }
      curY -= BLOCK_SIZE;
      blocks.push({
        x: curX,
        y: curY,
        hasCrystal: Math.random() < 0.25,
      });
    }

    pathBlocks.current = blocks;
    ballX.current = blocks[0].x;
    ballY.current = blocks[0].y;
  }, []);

  const initGame = useCallback(() => {
    isFalling.current = false;
    fallVy.current = 0;
    ballDirection.current = "right";
    cameraY.current = 0;
    trail.current = [];
    particles.current = [];
    rings.current = [];
    floatingTexts.current = [];
    shakeIntensity.current = 0;
    scoreRef.current = 0;
    setScore(0);
    hasSubmittedScore.current = false;
    spawnInitialPath();
  }, [spawnInitialPath]);

  // Turn Action (1 Tap anywhere or Space)
  const turnBall = useCallback(() => {
    if (gameState !== "playing" || isFalling.current) return;

    ballDirection.current = ballDirection.current === "right" ? "left" : "right";
    spawnBurst(ballX.current, ballY.current, "#fde047", 7, 0.85, false);
    audioSystem.playClick();
  }, [gameState, spawnBurst]);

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
      animTime.current += 1;
      const t = animTime.current;

      // Dynamic sky/atmosphere gradient shifting subtly as score climbs
      const skyPhase = (scoreRef.current * 0.08) % 360;
      const topHue = (224 + skyPhase * 0.45) % 360;
      const midHue = (232 + skyPhase * 0.55) % 360;
      const botHue = (248 + skyPhase * 0.65) % 360;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      skyGrad.addColorStop(0, `hsl(${topHue}, 44%, 13%)`);
      skyGrad.addColorStop(0.55, `hsl(${midHue}, 48%, 9%)`);
      skyGrad.addColorStop(1, `hsl(${botHue}, 52%, 5%)`);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Subtle atmospheric stars / dust motes
      ctx.fillStyle = "rgba(226, 232, 240, 0.16)";
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 73 + 29) % CANVAS_WIDTH);
        const sy = ((i * 97 + t * 0.18 + cameraY.current * -0.08) % CANVAS_HEIGHT + CANVAS_HEIGHT) % CANVAS_HEIGHT;
        const r = i % 3 === 0 ? 1.6 : 1;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (gameState === "playing") {
        if (!isFalling.current) {
          // Move Ball forward
          if (ballDirection.current === "right") {
            ballX.current += SPEED;
          } else {
            ballX.current -= SPEED;
          }
          ballY.current -= SPEED; // Always moving upwards in screen coords

          // Record ball glow trail
          trail.current.push({ x: ballX.current, y: ballY.current });
          if (trail.current.length > 16) trail.current.shift();

          // Camera follow
          const targetCamY = ballY.current - CANVAS_HEIGHT / 2;
          cameraY.current += (targetCamY - cameraY.current) * 0.15;

          // Check if Ball is on a valid Path Block
          const onBlock = pathBlocks.current.some((b) => {
            const dx = Math.abs(b.x - ballX.current);
            const dy = Math.abs(b.y - ballY.current);
            return dx < BLOCK_SIZE * 0.85 && dy < BLOCK_SIZE * 0.85;
          });

          if (!onBlock) {
            // Ball fell off the edge!
            isFalling.current = true;
            fallVy.current = 2;
            shakeIntensity.current = 8.5;
            spawnBurst(ballX.current, ballY.current, "#f43f5e", 16, 1.15, true);
            audioSystem.playGameOver();
          }

          // Check Crystals
          pathBlocks.current.forEach((b) => {
            if (b.hasCrystal) {
              const dist = Math.hypot(b.x - ballX.current, b.y - ballY.current);
              if (dist < BALL_RADIUS + 12) {
                b.hasCrystal = false;
                spawnBurst(b.x, b.y, "#fb7185", 16, 1.15, true);
                floatingTexts.current.push({ x: b.x, y: b.y - 10, text: "+2", color: "#fda4af", life: 0, maxLife: 32 });
                audioSystem.playCoin();
                setScore((s) => s + 2);
              }
            }
          });

          setScore((s) => s + 1);

          // Generate more path blocks dynamically
          const highestBlock = pathBlocks.current[pathBlocks.current.length - 1];
          if (highestBlock && ballY.current < highestBlock.y + 700) {
            let nextX = highestBlock.x;
            let nextY = highestBlock.y;
            for (let i = 0; i < 20; i++) {
              if (Math.random() > 0.5) nextX += BLOCK_SIZE;
              else nextX -= BLOCK_SIZE;
              nextY -= BLOCK_SIZE;
              pathBlocks.current.push({
                x: nextX,
                y: nextY,
                hasCrystal: Math.random() < 0.25,
              });
            }
          }

          // Cleanup passed blocks
          pathBlocks.current = pathBlocks.current.filter((b) => b.y < ballY.current + 500);
        } else {
          // Falling into abyss animation
          fallVy.current += 0.5;
          ballY.current += fallVy.current;

          if (fallVy.current > 15) {
            setGameState("gameover");
            return;
          }
        }
      }

      ctx.save();
      if (shakeIntensity.current > 0.1) {
        const sxOff = (Math.random() - 0.5) * shakeIntensity.current * 2;
        const syOff = (Math.random() - 0.5) * shakeIntensity.current * 2;
        ctx.translate(sxOff, syOff);
        shakeIntensity.current *= 0.85;
      } else {
        shakeIntensity.current = 0;
      }
      ctx.translate(0, -cameraY.current);

      // Draw Isometric 3D-Shaded Path Blocks
      const half = BLOCK_SIZE / 2;
      const depth = 13;
      const tileHue = (205 + skyPhase * 0.25) % 360;

      pathBlocks.current.forEach((block) => {
        const cx = block.x;
        const cy = block.y;

        // Distinct 3D left face
        ctx.fillStyle = `hsl(${tileHue}, 36%, 20%)`;
        ctx.beginPath();
        ctx.moveTo(cx - half, cy);
        ctx.lineTo(cx, cy + half * 0.7);
        ctx.lineTo(cx, cy + half * 0.7 + depth);
        ctx.lineTo(cx - half, cy + depth);
        ctx.closePath();
        ctx.fill();

        // Distinct 3D right face (darker shadow side)
        ctx.fillStyle = `hsl(${tileHue}, 42%, 12%)`;
        ctx.beginPath();
        ctx.moveTo(cx + half, cy);
        ctx.lineTo(cx, cy + half * 0.7);
        ctx.lineTo(cx, cy + half * 0.7 + depth);
        ctx.lineTo(cx + half, cy + depth);
        ctx.closePath();
        ctx.fill();

        // Lit isometric top face with subtle gradient
        const topGrad = ctx.createLinearGradient(cx - half, cy - half * 0.7, cx + half, cy + half * 0.7);
        topGrad.addColorStop(0, `hsl(${tileHue}, 45%, 36%)`);
        topGrad.addColorStop(1, `hsl(${tileHue}, 38%, 26%)`);
        ctx.fillStyle = topGrad;
        ctx.beginPath();
        ctx.moveTo(cx, cy - half * 0.7);
        ctx.lineTo(cx + half, cy);
        ctx.lineTo(cx, cy + half * 0.7);
        ctx.lineTo(cx - half, cy);
        ctx.closePath();
        ctx.fill();

        // Crisp glowing top edge bevel
        ctx.strokeStyle = `hsla(${tileHue}, 85%, 72%, 0.42)`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Sparkling Diamond Gem Collectible
        if (block.hasCrystal) {
          const bob = Math.sin(t * 0.1 + block.x * 0.05) * 3;
          const gx = cx;
          const gy = cy - 9 + bob;

          // Gem shadow on tile
          ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
          ctx.beginPath();
          ctx.ellipse(cx, cy + 1, 5.5, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();

          // Gem halo glow
          ctx.shadowColor = "#fb7185";
          ctx.shadowBlur = 14;
          const gemGrad = ctx.createLinearGradient(gx - 6, gy - 7, gx + 6, gy + 7);
          gemGrad.addColorStop(0, "#ffe4e6");
          gemGrad.addColorStop(0.5, "#f43f5e");
          gemGrad.addColorStop(1, "#9f1239");
          ctx.fillStyle = gemGrad;
          ctx.beginPath();
          ctx.moveTo(gx, gy - 8.5);
          ctx.lineTo(gx + 6.5, gy);
          ctx.lineTo(gx, gy + 8.5);
          ctx.lineTo(gx - 6.5, gy);
          ctx.closePath();
          ctx.fill();
          ctx.shadowBlur = 0;

          // Left bright facet
          ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
          ctx.beginPath();
          ctx.moveTo(gx, gy - 8.5);
          ctx.lineTo(gx - 6.5, gy);
          ctx.lineTo(gx, gy - 1);
          ctx.closePath();
          ctx.fill();

          // Periodic sparkle twinkle
          const twinkle = Math.sin(t * 0.18 + block.y * 0.1);
          if (twinkle > 0.65) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${(twinkle - 0.65) * 2.5})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(gx - 5, gy - 7);
            ctx.lineTo(gx + 5, gy - 7);
            ctx.moveTo(gx, gy - 12);
            ctx.lineTo(gx, gy - 2);
            ctx.stroke();
          }
        }
      });

      // Ball glow trail
      for (let i = 0; i < trail.current.length; i++) {
        const tp = trail.current[i];
        const ratio = (i + 1) / trail.current.length;
        ctx.fillStyle = `rgba(250, 204, 21, ${ratio * 0.34})`;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y - 3, BALL_RADIUS * ratio * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft contact shadow under ball when not falling
      if (!isFalling.current) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        ctx.beginPath();
        ctx.ellipse(ballX.current, ballY.current + 3, BALL_RADIUS * 0.9, BALL_RADIUS * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Rolling Neon Ball
      const ballDrawY = ballY.current - 4;
      ctx.shadowColor = "#facc15";
      ctx.shadowBlur = 20;
      const ballGrad = ctx.createRadialGradient(
        ballX.current - 3,
        ballDrawY - 3,
        1,
        ballX.current,
        ballDrawY,
        BALL_RADIUS
      );
      ballGrad.addColorStop(0, "#fef9c3");
      ballGrad.addColorStop(0.55, "#facc15");
      ballGrad.addColorStop(1, "#d97706");
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(ballX.current, ballDrawY, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Specular Inner Highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(ballX.current - 2.6, ballDrawY - 2.8, 2.7, 0, Math.PI * 2);
      ctx.fill();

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
        ctx.lineWidth = Math.max(0.8, 2.6 * (1 - p));
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Spark & gem particles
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

      // Floating +2 pop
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

      ctx.restore();

      animFrameId.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [gameState, spawnBurst]);

  // Spacebar Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        if (gameState === "playing") {
          turnBall();
        } else if (gameState === "start" && nickname.trim()) {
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
  }, [gameState, nickname, turnBall, initGame]);

  // Submit High Score to Supabase
  useEffect(() => {
    if (gameState === "gameover" && score > 0 && nickname.trim() && !hasSubmittedScore.current) {
      hasSubmittedScore.current = true;

      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem("zigzag_highscore", score.toString());
        triggerConfetti();
      }

      const submit = async () => {
        try {
          await supabase.from("game_scores").insert({
            nickname: nickname.trim().substring(0, 40),
            game_name: "zigzag_v1",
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

        {/* Live Score Counter */}
        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-yellow-400" />
            <span className="text-base font-black text-yellow-400 font-['JetBrains_Mono',monospace]">{score}</span>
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
            {isFullscreen ? <Minimize className="w-4 h-4 text-yellow-400" /> : <Maximize className="w-4 h-4" />}
          </button>
          <GameLeaderboard gameName="zigzag_v1" />
        </div>
      </div>

      {/* Main Full-Height Play Area */}
      <div 
        className="flex-1 w-full min-h-0 relative flex items-center justify-center p-2 sm:p-4 overflow-hidden cursor-pointer"
        onPointerDown={(e) => {
          e.preventDefault();
          if (gameState === "playing") turnBall();
        }}
      >
        <div className="relative w-full h-full max-w-[440px] max-h-[640px] rounded-3xl overflow-hidden shadow-2xl border-2 border-slate-800 bg-slate-900 flex items-center justify-center">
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
                <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-rose-500/10">
                  <Navigation className="w-8 h-8" />
                </div>

                <h2 className="text-2xl font-black font-['Outfit',sans-serif] text-white mb-1">Fell Off the Edge!</h2>
                <p className="text-sm text-slate-400 mb-6 font-['Outfit',sans-serif]">Tap with precision to turn the corner</p>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-6 shadow-inner">
                  <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-800/80">
                    <span className="text-sm font-semibold text-slate-400 font-['Outfit',sans-serif]">Total Score</span>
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
                  onClick={(e) => {
                    e.stopPropagation();
                    setGameState("playing");
                    initGame();
                    audioSystem.playClick();
                  }}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-base shadow-xl shadow-amber-500/25 hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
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
          gameTitle="ZigZag 3D"
          onStart={handleStartGame}
        />
      )}
    </div>
  );
}
