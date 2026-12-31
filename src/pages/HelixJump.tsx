import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import GameLeaderboard from "@/components/GameLeaderboard";
import GameLoginModal from "@/components/GameLoginModal";
import { audioSystem } from "@/utils/audio";
import { triggerConfetti } from "@/utils/confetti";
import { ArrowLeft, RotateCcw, Trophy, Volume2, VolumeX, Sparkles, Orbit, Maximize, Minimize } from "lucide-react";

interface FloorSlice {
  startAngle: number;
  endAngle: number;
  type: "safe" | "danger" | "gap";
}

interface Floor {
  y: number;
  slices: FloorSlice[];
  passed: boolean;
  destroyed: boolean;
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

interface SplatRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface TrailPoint {
  x: number;
  y: number;
  fire: boolean;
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
const PILLAR_X = CANVAS_WIDTH / 2;
const BALL_X = CANVAS_WIDTH / 2;
const BALL_RADIUS = 9;
const FLOOR_RADIUS = 135;
const FLOOR_GAP = 120;
const BALL_BASE_Y = 220;

export default function HelixJump() {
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
  const rotation = useRef(0);
  const rotationVelocity = useRef(0);
  const touchLastX = useRef<number | null>(null);

  const ballVy = useRef(0);
  const ballY = useRef(BALL_BASE_Y);
  const cameraY = useRef(0);
  const streak = useRef(0);
  const isFireball = useRef(false);
  const floors = useRef<Floor[]>([]);

  // Visual Juice Refs
  const particles = useRef<Particle[]>([]);
  const splats = useRef<SplatRing[]>([]);
  const trail = useRef<TrailPoint[]>([]);
  const floatingTexts = useRef<FloatingText[]>([]);
  const shakeIntensity = useRef(0);
  const animTime = useRef(0);

  const spawnSplash = useCallback((x: number, y: number, color: string, count: number, speedScale = 1, maxR = 32) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.PI + (Math.random() - 0.5) * Math.PI * 1.1;
      const spd = (1.6 + Math.random() * 2.8) * speedScale;
      particles.current.push({
        x: x + (Math.random() - 0.5) * 8,
        y,
        vx: Math.cos(angle) * spd * 1.25,
        vy: Math.sin(angle) * spd - 0.8,
        life: 0,
        maxLife: 18 + Math.floor(Math.random() * 14),
        size: 1.8 + Math.random() * 2.6,
        color,
      });
    }
    splats.current.push({
      x,
      y,
      radius: 6,
      maxRadius: maxR,
      life: 0,
      maxLife: 24,
      color,
    });
  }, []);

  const spawnFloorShatter = useCallback((fy: number) => {
    for (let i = 0; i < 28; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rx = PILLAR_X + Math.cos(angle) * (20 + Math.random() * FLOOR_RADIUS * 0.8);
      const ry = fy + Math.sin(angle) * (FLOOR_RADIUS * 0.25);
      particles.current.push({
        x: rx,
        y: ry,
        vx: Math.cos(angle) * (2.5 + Math.random() * 4.5),
        vy: Math.sin(angle) * 1.5 - 1.5 - Math.random() * 2.5,
        life: 0,
        maxLife: 30 + Math.floor(Math.random() * 18),
        size: 3 + Math.random() * 4.5,
        color: i % 3 === 0 ? "#fb923c" : i % 3 === 1 ? "#22d3ee" : "#facc15",
      });
    }
    splats.current.push({
      x: PILLAR_X,
      y: fy,
      radius: 18,
      maxRadius: FLOOR_RADIUS * 1.15,
      life: 0,
      maxLife: 26,
      color: "#fb923c",
    });
    shakeIntensity.current = 11;
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("helix_jump_highscore");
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

  const spawnFloor = useCallback((y: number): Floor => {
    // Generate randomized slices: 1 gap, 1-2 dangers, rest safe
    const gapAngle = Math.random() * Math.PI * 2;
    const gapSize = 1.05; // radians

    const slices: FloorSlice[] = [
      { startAngle: gapAngle, endAngle: gapAngle + gapSize, type: "gap" },
    ];

    // Danger zone
    const dangerAngle = (gapAngle + Math.PI + (Math.random() - 0.5) * 0.8) % (Math.PI * 2);
    const dangerSize = 0.7;
    slices.push({
      startAngle: dangerAngle,
      endAngle: dangerAngle + dangerSize,
      type: "danger",
    });

    // Fill remaining with safe
    slices.push({
      startAngle: gapAngle + gapSize,
      endAngle: gapAngle + Math.PI * 2,
      type: "safe",
    });

    return {
      y,
      slices,
      passed: false,
      destroyed: false,
    };
  }, []);

  const initGame = useCallback(() => {
    rotation.current = 0;
    rotationVelocity.current = 0;
    ballVy.current = 0;
    ballY.current = BALL_BASE_Y;
    cameraY.current = 0;
    streak.current = 0;
    isFireball.current = false;
    particles.current = [];
    splats.current = [];
    trail.current = [];
    floatingTexts.current = [];
    shakeIntensity.current = 0;
    setScore(0);
    hasSubmittedScore.current = false;

    // Generate initial 12 floors
    const initialFloors: Floor[] = [];
    for (let i = 0; i < 12; i++) {
      initialFloors.push(spawnFloor(BALL_BASE_Y + 50 + i * FLOOR_GAP));
    }
    floors.current = initialFloors;
  }, [spawnFloor]);

  // Touch and Drag Controls for rotating pillar
  const handlePointerDown = (e: React.PointerEvent) => {
    touchLastX.current = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (touchLastX.current === null) return;
    const deltaX = e.clientX - touchLastX.current;
    rotationVelocity.current = deltaX * 0.009;
    rotation.current += rotationVelocity.current;
    touchLastX.current = e.clientX;
  };

  const handlePointerUp = () => {
    touchLastX.current = null;
  };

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

      // Rich vertical atmospheric gradient backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      bgGrad.addColorStop(0, "#102140");
      bgGrad.addColorStop(0.45, "#0b1428");
      bgGrad.addColorStop(1, "#130b24");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Subtle vertical ambient light shaft
      const shaftGrad = ctx.createLinearGradient(PILLAR_X - 110, 0, PILLAR_X + 110, 0);
      shaftGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
      shaftGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.055)");
      shaftGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = shaftGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Subtle floating dust motes
      ctx.fillStyle = "rgba(186, 230, 253, 0.14)";
      for (let i = 0; i < 16; i++) {
        const mx = (i * 61 + 19) % CANVAS_WIDTH;
        const my = ((i * 83 - t * 0.25 - cameraY.current * 0.15) % CANVAS_HEIGHT + CANVAS_HEIGHT) % CANVAS_HEIGHT;
        ctx.beginPath();
        ctx.arc(mx, my, i % 3 === 0 ? 1.5 : 1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (gameState === "playing") {
        // Apply rotation inertia
        rotationVelocity.current *= 0.92;
        rotation.current += rotationVelocity.current;

        // Ball gravity
        ballVy.current += 0.36;
        ballY.current += ballVy.current;

        // Record trail (stronger fire trail during multi-floor smash)
        trail.current.push({ x: BALL_X, y: ballY.current, fire: isFireball.current });
        if (trail.current.length > (isFireball.current ? 18 : 10)) trail.current.shift();

        // Spawn ambient fire embers while falling in fireball state
        if (isFireball.current && t % 2 === 0) {
          particles.current.push({
            x: BALL_X + (Math.random() - 0.5) * 10,
            y: ballY.current - 4,
            vx: (Math.random() - 0.5) * 1.6,
            vy: -1.5 - Math.random() * 2,
            life: 0,
            maxLife: 16,
            size: 2.5 + Math.random() * 3,
            color: Math.random() > 0.4 ? "#f97316" : "#fde047",
          });
        }

        // Camera follow
        const targetCamY = ballY.current - BALL_BASE_Y;
        cameraY.current += (targetCamY - cameraY.current) * 0.15;

        // Check floor collisions
        floors.current.forEach((floor) => {
          if (floor.destroyed) return;

          // Check if ball is hitting this floor's horizontal plane
          if (
            ballY.current + BALL_RADIUS >= floor.y &&
            ballY.current - BALL_RADIUS <= floor.y + 12 &&
            ballVy.current > 0
          ) {
            // Find current hit slice based on rotation
            let hitAngle = (Math.PI / 2 - (rotation.current % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

            // Check if ball falls inside the GAP slice
            const inGap = floor.slices.some(
              (s) => s.type === "gap" && hitAngle >= (s.startAngle % (Math.PI * 2)) && hitAngle <= (s.endAngle % (Math.PI * 2))
            );

            if (inGap) {
              // Ball passes cleanly through gap!
              if (!floor.passed) {
                floor.passed = true;
                streak.current += 1;
                setScore((s) => s + 1);
                floatingTexts.current.push({ x: BALL_X + 26, y: floor.y, text: "+1", color: "#7dd3fc", life: 0, maxLife: 28 });
                audioSystem.playCoin();

                if (streak.current >= 3) {
                  isFireball.current = true;
                }
              }
            } else {
              // Hits platform surface
              if (isFireball.current) {
                // Fireball smashes through floor!
                floor.destroyed = true;
                isFireball.current = false;
                streak.current = 0;
                spawnFloorShatter(floor.y);
                floatingTexts.current.push({ x: BALL_X, y: floor.y - 10, text: "+2 SMASH", color: "#fdba74", life: 0, maxLife: 38 });
                audioSystem.playJump();
                setScore((s) => s + 2);
              } else {
                // Check if hit danger slice
                const inDanger = floor.slices.some(
                  (s) => s.type === "danger" && hitAngle >= (s.startAngle % (Math.PI * 2)) && hitAngle <= (s.endAngle % (Math.PI * 2))
                );

                if (inDanger) {
                  // DEAD!
                  spawnSplash(BALL_X, floor.y, "#ef4444", 20, 1.35, 42);
                  shakeIntensity.current = 10;
                  audioSystem.playGameOver();
                  setGameState("gameover");
                  return;
                }

                // Bounce normally with paint-splash droplets
                ballY.current = floor.y - BALL_RADIUS;
                ballVy.current = -7.5;
                streak.current = 0;
                spawnSplash(BALL_X, floor.y, "#facc15", 10, 0.9, 28);
                audioSystem.playJump();
              }
            }
          }
        });

        // Spawn more floors dynamically as ball descends
        const lowestFloor = floors.current[floors.current.length - 1];
        if (lowestFloor && ballY.current > lowestFloor.y - 600) {
          floors.current.push(spawnFloor(lowestFloor.y + FLOOR_GAP));
        }

        // Clean up passed floors
        floors.current = floors.current.filter((f) => f.y > ballY.current - 400);
      }

      ctx.save();
      if (shakeIntensity.current > 0.1) {
        const sxOff = (Math.random() - 0.5) * shakeIntensity.current * 2;
        const syOff = (Math.random() - 0.5) * shakeIntensity.current * 2;
        ctx.translate(sxOff, syOff);
        shakeIntensity.current *= 0.84;
      } else {
        shakeIntensity.current = 0;
      }
      ctx.translate(0, -cameraY.current);

      // Draw Central Cylindrical Pillar with 3D lighting gradient
      const pillarGrad = ctx.createLinearGradient(PILLAR_X - 18, 0, PILLAR_X + 18, 0);
      pillarGrad.addColorStop(0, "#0f172a");
      pillarGrad.addColorStop(0.32, "#334155");
      pillarGrad.addColorStop(0.6, "#1e293b");
      pillarGrad.addColorStop(1, "#0b1120");
      ctx.shadowColor = "rgba(56, 189, 248, 0.25)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = pillarGrad;
      ctx.fillRect(PILLAR_X - 18, cameraY.current - 120, 36, CANVAS_HEIGHT + 240);
      ctx.shadowBlur = 0;

      // Find nearest intact floor below ball for soft shadow plate
      let shadowFloorY: number | null = null;
      for (let i = 0; i < floors.current.length; i++) {
        const fl = floors.current[i];
        if (!fl.destroyed && fl.y >= ballY.current) {
          if (shadowFloorY === null || fl.y < shadowFloorY) {
            shadowFloorY = fl.y;
          }
        }
      }

      // Draw Rotating Floor Discs with Double-Layer 3D Depth Shading
      const thickness = 11;
      floors.current.forEach((floor) => {
        if (floor.destroyed) return;

        const fy = floor.y;
        const currentRot = rotation.current;
        const ry = FLOOR_RADIUS * 0.32;

        // First pass: extruded darker bottom thickness layer
        floor.slices.forEach((slice) => {
          if (slice.type === "gap") return;
          const sAngle = slice.startAngle + currentRot;
          const eAngle = slice.endAngle + currentRot;

          ctx.fillStyle = slice.type === "danger" ? "#991b1b" : "#0e7490";
          ctx.beginPath();
          ctx.ellipse(PILLAR_X, fy + thickness, FLOOR_RADIUS, ry, 0, sAngle, eAngle);
          ctx.lineTo(PILLAR_X, fy + thickness);
          ctx.closePath();
          ctx.fill();
        });

        // Second pass: lit top surface with gradient highlight
        floor.slices.forEach((slice) => {
          if (slice.type === "gap") return;
          const sAngle = slice.startAngle + currentRot;
          const eAngle = slice.endAngle + currentRot;

          const sliceGrad = ctx.createRadialGradient(PILLAR_X, fy - 12, 16, PILLAR_X, fy, FLOOR_RADIUS);
          if (slice.type === "danger") {
            sliceGrad.addColorStop(0, "#fca5a5");
            sliceGrad.addColorStop(0.35, "#ef4444");
            sliceGrad.addColorStop(1, "#b91c1c");
            ctx.shadowColor = "rgba(239, 68, 68, 0.45)";
          } else {
            sliceGrad.addColorStop(0, "#a5f3fc");
            sliceGrad.addColorStop(0.38, "#06b6d4");
            sliceGrad.addColorStop(1, "#0284c7");
            ctx.shadowColor = "rgba(6, 182, 212, 0.4)";
          }
          ctx.shadowBlur = 10;
          ctx.fillStyle = sliceGrad;
          ctx.beginPath();
          ctx.ellipse(PILLAR_X, fy, FLOOR_RADIUS, ry, 0, sAngle, eAngle);
          ctx.lineTo(PILLAR_X, fy);
          ctx.closePath();
          ctx.fill();

          // Crisp specular top rim edge
          ctx.shadowBlur = 0;
          ctx.strokeStyle = slice.type === "danger" ? "rgba(254, 202, 202, 0.55)" : "rgba(207, 250, 254, 0.55)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(PILLAR_X, fy, FLOOR_RADIUS, ry, 0, sAngle, eAngle);
          ctx.stroke();
        });

        // Soft shadow plate under ball projected onto the nearest floor
        if (shadowFloorY === fy) {
          const dist = Math.max(0, fy - ballY.current);
          const shadowScale = Math.max(0.35, 1 - dist / 150);
          ctx.fillStyle = `rgba(2, 6, 23, ${0.46 * shadowScale})`;
          ctx.beginPath();
          ctx.ellipse(BALL_X, fy + 2, BALL_RADIUS * 1.45 * shadowScale, BALL_RADIUS * 0.58 * shadowScale, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Expanding paint-splat / smash rings
      for (let i = splats.current.length - 1; i >= 0; i--) {
        const sp = splats.current[i];
        sp.life += 1;
        if (sp.life >= sp.maxLife) {
          splats.current.splice(i, 1);
          continue;
        }
        const p = sp.life / sp.maxLife;
        const rx = sp.radius + (sp.maxRadius - sp.radius) * (1 - Math.pow(1 - p, 3));
        ctx.strokeStyle = sp.color;
        ctx.globalAlpha = (1 - p) * 0.8;
        ctx.lineWidth = Math.max(1, 3 * (1 - p));
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, rx, rx * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Ball trail (glowing fire ribbon during multi-floor smash)
      for (let i = 0; i < trail.current.length; i++) {
        const tp = trail.current[i];
        const ratio = (i + 1) / trail.current.length;
        ctx.globalAlpha = ratio * (tp.fire ? 0.62 : 0.28);
        ctx.fillStyle = tp.fire ? (i % 2 === 0 ? "#f97316" : "#fde047") : "#facc15";
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, BALL_RADIUS * ratio * (tp.fire ? 1.05 : 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw Bouncing Neon Ball
      ctx.shadowColor = isFireball.current ? "#f97316" : "#facc15";
      ctx.shadowBlur = isFireball.current ? 24 : 16;
      const ballGrad = ctx.createRadialGradient(BALL_X - 2.5, ballY.current - 2.5, 1, BALL_X, ballY.current, BALL_RADIUS);
      if (isFireball.current) {
        ballGrad.addColorStop(0, "#fef9c3");
        ballGrad.addColorStop(0.5, "#f97316");
        ballGrad.addColorStop(1, "#c2410c");
      } else {
        ballGrad.addColorStop(0, "#fef9c3");
        ballGrad.addColorStop(0.55, "#facc15");
        ballGrad.addColorStop(1, "#ca8a04");
      }
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(BALL_X, ballY.current, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Inner glossy highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(BALL_X - 2.5, ballY.current - 2.5, 2.7, 0, Math.PI * 2);
      ctx.fill();

      // Paint-splash & shatter particles
      for (let i = particles.current.length - 1; i >= 0; i--) {
        const pt = particles.current[i];
        pt.life += 1;
        if (pt.life >= pt.maxLife) {
          particles.current.splice(i, 1);
          continue;
        }
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.18;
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
        ctx.fillText(ft.text, ft.x, ft.y - p * 24);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      animFrameId.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [gameState, spawnFloor, spawnSplash, spawnFloorShatter]);

  // Submit High Score to Supabase
  useEffect(() => {
    if (gameState === "gameover" && score > 0 && nickname.trim() && !hasSubmittedScore.current) {
      hasSubmittedScore.current = true;

      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem("helix_jump_highscore", score.toString());
        triggerConfetti();
      }

      const submit = async () => {
        try {
          await supabase.from("game_scores").insert({
            nickname: nickname.trim().substring(0, 40),
            game_name: "helix_jump_v1",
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
            <Orbit className="w-3.5 h-3.5 text-cyan-400" />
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
          <GameLeaderboard gameName="helix_jump_v1" />
        </div>
      </div>

      {/* Main Full-Height Play Area */}
      <div 
        className="flex-1 w-full min-h-0 relative flex items-center justify-center p-2 sm:p-4 overflow-hidden touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div className="relative w-full h-full max-w-[440px] max-h-[640px] rounded-3xl overflow-hidden shadow-2xl border-2 border-slate-800 bg-slate-900 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-full object-contain block cursor-ew-resize"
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
                  <Orbit className="w-8 h-8" />
                </div>

                <h2 className="text-2xl font-black font-['Outfit',sans-serif] text-white mb-1">Hit the Danger Zone!</h2>
                <p className="text-sm text-slate-400 mb-6 font-['Outfit',sans-serif]">Rotate the tower and drop through the gaps</p>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-6 shadow-inner">
                  <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-800/80">
                    <span className="text-sm font-semibold text-slate-400 font-['Outfit',sans-serif]">Floors Cleared</span>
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

      {/* Start Game Modal - At Root Level */}
      {gameState === "start" && (
        <GameLoginModal
          gameTitle="Helix Jump"
          onStart={handleStartGame}
        />
      )}
    </div>
  );
}
