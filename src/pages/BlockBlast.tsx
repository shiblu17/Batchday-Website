import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import GameLeaderboard from "@/components/GameLeaderboard";
import GameLoginModal from "@/components/GameLoginModal";
import { audioSystem } from "@/utils/audio";
import { triggerConfetti } from "@/utils/confetti";
import { ArrowLeft, RotateCcw, Trophy, Volume2, VolumeX, Sparkles, Grid3X3, Maximize, Minimize } from "lucide-react";

const GRID_SIZE = 8;

interface PieceShape {
  id: number;
  shape: number[][]; // 2D array of 1s and 0s
  color: string;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface LineFlash {
  type: "row" | "col";
  index: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
  isCombo: boolean;
}

const SHAPES = [
  // 1x1
  { shape: [[1]], color: "#facc15" },
  // 2x2
  { shape: [[1, 1], [1, 1]], color: "#38bdf8" },
  // 3x3
  { shape: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], color: "#ec4899" },
  // Lines
  { shape: [[1, 1]], color: "#a855f7" },
  { shape: [[1, 1, 1]], color: "#06b6d4" },
  { shape: [[1, 1, 1, 1]], color: "#22c55e" },
  { shape: [[1], [1]], color: "#a855f7" },
  { shape: [[1], [1], [1]], color: "#06b6d4" },
  { shape: [[1], [1], [1], [1]], color: "#22c55e" },
  // L-Shapes
  { shape: [[1, 0], [1, 0], [1, 1]], color: "#f97316" },
  { shape: [[0, 1], [0, 1], [1, 1]], color: "#f97316" },
  { shape: [[1, 1, 1], [1, 0, 0]], color: "#f97316" },
  // T-Shapes
  { shape: [[1, 1, 1], [0, 1, 0]], color: "#6366f1" },
];

// Visual color helper for glossy 3D beveled shading
function shadeHex(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + Math.round(2.55 * percent)));
  return `rgb(${r}, ${g}, ${b})`;
}

function getGlossyBlockStyle(color: string, size: "board" | "tray" = "board"): React.CSSProperties {
  const topLight = shadeHex(color, 30);
  const mid = color;
  const bottomDark = shadeHex(color, -28);
  const rimShadow = shadeHex(color, -45);
  return {
    background: `linear-gradient(155deg, ${topLight} 0%, ${mid} 45%, ${bottomDark} 100%)`,
    boxShadow:
      size === "board"
        ? `0 4px 10px rgba(0, 0, 0, 0.42), 0 0 12px ${color}55, inset 0 1.5px 0 rgba(255, 255, 255, 0.55), inset 0 -2.5px 4px ${rimShadow}, inset 1.5px 0 0 rgba(255, 255, 255, 0.22)`
        : `0 2px 6px rgba(0, 0, 0, 0.4), 0 0 8px ${color}55, inset 0 1px 0 rgba(255, 255, 255, 0.55), inset 0 -1.5px 2.5px ${rimShadow}`,
    border: `1px solid ${shadeHex(color, 18)}66`,
  };
}

export default function BlockBlast() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [grid, setGrid] = useState<(string | null)[][]>(() =>
    Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null))
  );
  const [pieces, setPieces] = useState<PieceShape[]>([]);
  const [selectedPieceIndex, setSelectedPieceIndex] = useState<number | null>(null);
  const [hoverCell, setHoverCell] = useState<{ r: number; c: number } | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [comboText, setComboText] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const hasSubmittedScore = useRef(false);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);
  const boardContainerRef = useRef<HTMLDivElement>(null);
  const boardShakeRef = useRef<number>(0);
  const particlesRef = useRef<BurstParticle[]>([]);
  const flashesRef = useRef<LineFlash[]>([]);
  const popupsRef = useRef<FloatingPopup[]>([]);
  const fxAnimId = useRef<number>();

  // Sound Synthesizer
  const playBlastSound = useCallback((comboCount: number) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const baseFreq = 300 + comboCount * 120;
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 2, ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch (e) {
      audioSystem.playCoin();
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("block_blast_highscore");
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

  // HiDPI FX Canvas loop for particle bursts, line-sweep flashes, screen shake & COMBO popups
  useEffect(() => {
    const canvas = fxCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const SIZE = 360;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== SIZE * dpr || canvas.height !== SIZE * dpr) {
      canvas.width = SIZE * dpr;
      canvas.height = SIZE * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const renderFx = () => {
      ctx.clearRect(0, 0, SIZE, SIZE);

      // Subtle decaying screen shake on the board container
      if (boardContainerRef.current) {
        if (boardShakeRef.current > 0.15) {
          const sx = (Math.random() - 0.5) * boardShakeRef.current * 2;
          const sy = (Math.random() - 0.5) * boardShakeRef.current * 2;
          boardContainerRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
          boardShakeRef.current *= 0.84;
        } else if (boardShakeRef.current !== 0) {
          boardShakeRef.current = 0;
          boardContainerRef.current.style.transform = "";
        }
      }

      const cellStep = (SIZE - 16) / GRID_SIZE;
      const offset = 8;

      // Line-sweep flashes
      for (let i = flashesRef.current.length - 1; i >= 0; i--) {
        const fl = flashesRef.current[i];
        fl.life += 1;
        const t = fl.life / fl.maxLife;
        if (t >= 1) {
          flashesRef.current.splice(i, 1);
          continue;
        }
        const alpha = (1 - t) * 0.9;
        const sweep = t * (SIZE + 80) - 40;
        ctx.save();
        if (fl.type === "row") {
          const y = offset + fl.index * cellStep;
          const beamGrad = ctx.createLinearGradient(0, y, SIZE, y);
          beamGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          beamGrad.addColorStop(0.5, `rgba(255, 245, 200, ${alpha})`);
          beamGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = beamGrad;
          ctx.fillRect(0, y + 2, SIZE, cellStep - 4);

          const headGrad = ctx.createRadialGradient(sweep, y + cellStep / 2, 2, sweep, y + cellStep / 2, 56);
          headGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          headGrad.addColorStop(0.45, `${fl.color}${Math.round(alpha * 180).toString(16).padStart(2, "0")}`);
          headGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = headGrad;
          ctx.fillRect(0, y - 10, SIZE, cellStep + 20);
        } else {
          const x = offset + fl.index * cellStep;
          const beamGrad = ctx.createLinearGradient(x, 0, x, SIZE);
          beamGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          beamGrad.addColorStop(0.5, `rgba(255, 245, 200, ${alpha})`);
          beamGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = beamGrad;
          ctx.fillRect(x + 2, 0, cellStep - 4, SIZE);

          const headGrad = ctx.createRadialGradient(x + cellStep / 2, sweep, 2, x + cellStep / 2, sweep, 56);
          headGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          headGrad.addColorStop(0.45, `${fl.color}${Math.round(alpha * 180).toString(16).padStart(2, "0")}`);
          headGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = headGrad;
          ctx.fillRect(x - 10, 0, cellStep + 20, SIZE);
        }
        ctx.restore();
      }

      // Particle bursts
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.985;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size, 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating COMBO ×N! & +PTS popups rendered on canvas
      for (let i = popupsRef.current.length - 1; i >= 0; i--) {
        const pop = popupsRef.current[i];
        pop.life += 1;
        const t = pop.life / pop.maxLife;
        if (t >= 1) {
          popupsRef.current.splice(i, 1);
          continue;
        }
        const y = pop.y - t * (pop.isCombo ? 48 : 32);
        const popScale = t < 0.16 ? 0.65 + (t / 0.16) * 0.5 : 1.15 - (t - 0.16) * 0.18;
        const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);

        ctx.save();
        ctx.translate(pop.x, y);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = alpha;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (pop.isCombo) {
          ctx.font = "900 28px 'Outfit', sans-serif";
          ctx.lineWidth = 6;
          ctx.strokeStyle = "rgba(18, 10, 34, 0.92)";
          ctx.strokeText(pop.text, 0, 0);

          const txtGrad = ctx.createLinearGradient(0, -14, 0, 14);
          txtGrad.addColorStop(0, "#fff7d6");
          txtGrad.addColorStop(0.5, "#fbbf24");
          txtGrad.addColorStop(1, "#f97316");
          ctx.shadowColor = "rgba(251, 191, 36, 0.75)";
          ctx.shadowBlur = 16;
          ctx.fillStyle = txtGrad;
          ctx.fillText(pop.text, 0, 0);

          if (pop.subText) {
            ctx.shadowBlur = 8;
            ctx.font = "700 13px 'JetBrains Mono', monospace";
            ctx.lineWidth = 4;
            ctx.strokeStyle = "rgba(18, 10, 34, 0.9)";
            ctx.strokeText(pop.subText, 0, 22);
            ctx.fillStyle = "#fde68a";
            ctx.fillText(pop.subText, 0, 22);
          }
        } else {
          ctx.font = "800 16px 'JetBrains Mono', monospace";
          ctx.lineWidth = 4;
          ctx.strokeStyle = "rgba(18, 10, 34, 0.85)";
          ctx.strokeText(pop.text, 0, 0);
          ctx.shadowColor = pop.color;
          ctx.shadowBlur = 10;
          ctx.fillStyle = "#fef3c7";
          ctx.fillText(pop.text, 0, 0);
        }
        ctx.restore();
      }

      fxAnimId.current = requestAnimationFrame(renderFx);
    };

    renderFx();
    return () => {
      if (fxAnimId.current) cancelAnimationFrame(fxAnimId.current);
    };
  }, []);

  const spawnClearEffects = useCallback(
    (
      rowsToClear: number[],
      colsToClear: number[],
      cellColors: Record<string, string>,
      totalLines: number,
      pointsEarned: number
    ) => {
      const SIZE = 360;
      const offset = 8;
      const cellStep = (SIZE - 16) / GRID_SIZE;

      rowsToClear.forEach((r) => {
        flashesRef.current.push({
          type: "row",
          index: r,
          life: 0,
          maxLife: 24,
          color: "#fbbf24",
        });
      });

      colsToClear.forEach((c) => {
        flashesRef.current.push({
          type: "col",
          index: c,
          life: 0,
          maxLife: 24,
          color: "#38bdf8",
        });
      });

      const clearedKeys = new Set<string>();
      rowsToClear.forEach((r) => {
        for (let c = 0; c < GRID_SIZE; c++) clearedKeys.add(`${r}-${c}`);
      });
      colsToClear.forEach((c) => {
        for (let r = 0; r < GRID_SIZE; r++) clearedKeys.add(`${r}-${c}`);
      });

      clearedKeys.forEach((key) => {
        const [rStr, cStr] = key.split("-");
        const r = parseInt(rStr, 10);
        const c = parseInt(cStr, 10);
        const cx = offset + (c + 0.5) * cellStep;
        const cy = offset + (r + 0.5) * cellStep;
        const baseColor = cellColors[key] || "#fbbf24";

        for (let k = 0; k < 5; k++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.4 + Math.random() * 3.8;
          particlesRef.current.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            size: 3 + Math.random() * 4.5,
            color: k === 0 ? "#fef08a" : baseColor,
            alpha: 1,
            life: 0,
            maxLife: 28 + Math.floor(Math.random() * 18),
          });
        }
      });

      boardShakeRef.current = Math.min(8, 3.5 + totalLines * 1.8);

      if (totalLines >= 2) {
        popupsRef.current.push({
          x: SIZE / 2,
          y: SIZE / 2,
          text: `COMBO ×${totalLines}!`,
          subText: `+${pointsEarned} PTS`,
          color: "#fbbf24",
          life: 0,
          maxLife: 62,
          isCombo: true,
        });
      } else {
        popupsRef.current.push({
          x: SIZE / 2,
          y: SIZE / 2 - 12,
          text: `+${pointsEarned}`,
          color: "#fbbf24",
          life: 0,
          maxLife: 42,
          isCombo: false,
        });
      }
    },
    []
  );

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const generateNewPieces = useCallback(() => {
    const newP: PieceShape[] = [];
    for (let i = 0; i < 3; i++) {
      const template = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      newP.push({
        id: Math.random(),
        shape: template.shape,
        color: template.color,
      });
    }
    setPieces(newP);
    setSelectedPieceIndex(null);
  }, []);

  const initGame = useCallback(() => {
    setGrid(Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null)));
    setScore(0);
    setComboText(null);
    setHoverCell(null);
    particlesRef.current = [];
    flashesRef.current = [];
    popupsRef.current = [];
    boardShakeRef.current = 0;
    hasSubmittedScore.current = false;
    generateNewPieces();
  }, [generateNewPieces]);

  // Check if piece can fit at row, col
  const canFit = (currentGrid: (string | null)[][], shape: number[][], r: number, c: number) => {
    const sRows = shape.length;
    const sCols = shape[0].length;

    if (r + sRows > GRID_SIZE || c + sCols > GRID_SIZE) return false;

    for (let i = 0; i < sRows; i++) {
      for (let j = 0; j < sCols; j++) {
        if (shape[i][j] === 1 && currentGrid[r + i][c + j] !== null) {
          return false;
        }
      }
    }
    return true;
  };

  // Check if any piece can fit anywhere on board
  const checkGameOver = (currentGrid: (string | null)[][], currentPieces: PieceShape[]) => {
    for (const piece of currentPieces) {
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (canFit(currentGrid, piece.shape, r, c)) {
            return false; // Still can place!
          }
        }
      }
    }
    return true; // No moves left -> GAME OVER!
  };

  // Compute glowing placement preview outline for selected/hovered piece
  const previewState = useMemo(() => {
    const cells = new Set<string>();
    const clearRows = new Set<number>();
    const clearCols = new Set<number>();
    if (gameState !== "playing" || selectedPieceIndex === null || !hoverCell) {
      return { cells, valid: false, color: "#fbbf24", clearRows, clearCols };
    }
    const piece = pieces[selectedPieceIndex];
    if (!piece) {
      return { cells, valid: false, color: "#fbbf24", clearRows, clearCols };
    }
    const valid = canFit(grid, piece.shape, hoverCell.r, hoverCell.c);
    for (let i = 0; i < piece.shape.length; i++) {
      for (let j = 0; j < piece.shape[0].length; j++) {
        if (piece.shape[i][j] === 1) {
          const rr = hoverCell.r + i;
          const cc = hoverCell.c + j;
          if (rr >= 0 && rr < GRID_SIZE && cc >= 0 && cc < GRID_SIZE) {
            cells.add(`${rr}-${cc}`);
          }
        }
      }
    }
    if (valid) {
      const tempGrid = grid.map((row) => [...row]);
      for (let i = 0; i < piece.shape.length; i++) {
        for (let j = 0; j < piece.shape[0].length; j++) {
          if (piece.shape[i][j] === 1) {
            tempGrid[hoverCell.r + i][hoverCell.c + j] = piece.color;
          }
        }
      }
      for (let i = 0; i < GRID_SIZE; i++) {
        if (tempGrid[i].every((c) => c !== null)) clearRows.add(i);
      }
      for (let j = 0; j < GRID_SIZE; j++) {
        let full = true;
        for (let i = 0; i < GRID_SIZE; i++) {
          if (tempGrid[i][j] === null) {
            full = false;
            break;
          }
        }
        if (full) clearCols.add(j);
      }
    }
    return { cells, valid, color: piece.color, clearRows, clearCols };
  }, [gameState, selectedPieceIndex, hoverCell, pieces, grid]);

  // Place Selected Piece on Cell
  const handleCellClick = (r: number, c: number) => {
    if (gameState !== "playing" || selectedPieceIndex === null) return;
    const piece = pieces[selectedPieceIndex];
    if (!piece) return;

    if (!canFit(grid, piece.shape, r, c)) {
      audioSystem.playClick();
      return;
    }

    // Place piece
    const newGrid = grid.map((row) => [...row]);
    let placedBlocksCount = 0;
    for (let i = 0; i < piece.shape.length; i++) {
      for (let j = 0; j < piece.shape[0].length; j++) {
        if (piece.shape[i][j] === 1) {
          newGrid[r + i][c + j] = piece.color;
          placedBlocksCount += 1;
        }
      }
    }

    audioSystem.playClick();
    let pointsEarned = placedBlocksCount * 10;

    // Line clearing logic
    const rowsToClear: number[] = [];
    const colsToClear: number[] = [];

    // Check rows
    for (let i = 0; i < GRID_SIZE; i++) {
      if (newGrid[i].every((cell) => cell !== null)) {
        rowsToClear.push(i);
      }
    }

    // Check cols
    for (let j = 0; j < GRID_SIZE; j++) {
      let fullCol = true;
      for (let i = 0; i < GRID_SIZE; i++) {
        if (newGrid[i][j] === null) {
          fullCol = false;
          break;
        }
      }
      if (fullCol) colsToClear.push(j);
    }

    const totalLines = rowsToClear.length + colsToClear.length;
    if (totalLines > 0) {
      playBlastSound(totalLines);
      pointsEarned += totalLines * 80 * totalLines; // combo exponential multiplier!

      // Capture colors before clearing for particle bursts
      const clearedColors: Record<string, string> = {};
      rowsToClear.forEach((rowIdx) => {
        for (let cIdx = 0; cIdx < GRID_SIZE; cIdx++) {
          clearedColors[`${rowIdx}-${cIdx}`] = newGrid[rowIdx][cIdx] || piece.color;
        }
      });
      colsToClear.forEach((colIdx) => {
        for (let rIdx = 0; rIdx < GRID_SIZE; rIdx++) {
          clearedColors[`${rIdx}-${colIdx}`] = newGrid[rIdx][colIdx] || piece.color;
        }
      });

      spawnClearEffects(rowsToClear, colsToClear, clearedColors, totalLines, pointsEarned);

      if (totalLines >= 2) {
        setComboText(`COMBO ×${totalLines}!`);
        setTimeout(() => setComboText(null), 1200);
      }

      // Clear matching rows
      rowsToClear.forEach((rowIdx) => {
        for (let cIdx = 0; cIdx < GRID_SIZE; cIdx++) {
          newGrid[rowIdx][cIdx] = null;
        }
      });

      // Clear matching cols
      colsToClear.forEach((colIdx) => {
        for (let rIdx = 0; rIdx < GRID_SIZE; rIdx++) {
          newGrid[rIdx][colIdx] = null;
        }
      });
    }

    setGrid(newGrid);
    setScore((s) => s + pointsEarned);
    setHoverCell(null);

    // Remove used piece
    const updatedPieces = pieces.filter((_, idx) => idx !== selectedPieceIndex);
    setSelectedPieceIndex(null);

    // If all 3 used -> spawn 3 more
    if (updatedPieces.length === 0) {
      generateNewPieces();
    } else {
      setPieces(updatedPieces);
      // Check Game Over on remaining pieces
      if (checkGameOver(newGrid, updatedPieces)) {
        audioSystem.playGameOver();
        setGameState("gameover");
      }
    }
  };

  // Submit High Score to Supabase
  useEffect(() => {
    if (gameState === "gameover" && score > 0 && nickname.trim() && !hasSubmittedScore.current) {
      hasSubmittedScore.current = true;

      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem("block_blast_highscore", score.toString());
        triggerConfetti();
      }

      const submit = async () => {
        try {
          await supabase.from("game_scores").insert({
            nickname: nickname.trim().substring(0, 40),
            game_name: "block_blast_v1",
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
          "radial-gradient(circle at 50% 18%, rgba(124, 58, 237, 0.18), transparent 48%), linear-gradient(165deg, #0d0a1a 0%, #161029 48%, #0a0c16 100%)",
        fontFamily: "'Outfit', sans-serif",
      }}
    >
      {/* Top Header Navbar */}
      <div className="w-full px-3 py-2 flex items-center justify-between shrink-0 bg-[#120d22]/80 backdrop-blur-md border-b border-violet-300/10 z-20">
        <Link
          to="/game"
          className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors py-1.5 px-3 rounded-xl bg-white/5 border border-white/10"
        >
          <ArrowLeft className="w-4 h-4" />
          Game Zone
        </Link>

        {/* Live Score Counter */}
        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-xl bg-[#0c0918]/90 border border-amber-400/25 shadow-[0_0_16px_rgba(251,191,36,0.12)] flex items-center gap-1.5">
            <Grid3X3 className="w-3.5 h-3.5 text-amber-400" />
            <span
              className="text-base font-black text-amber-300 tabular-nums"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              {score}
            </span>
          </div>
          <div className="hidden xs:flex px-2.5 py-1 rounded-xl bg-[#0c0918]/90 border border-violet-300/15 items-center gap-1">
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
            {isFullscreen ? <Minimize className="w-4 h-4 text-amber-400" /> : <Maximize className="w-4 h-4" />}
          </button>
          <GameLeaderboard gameName="block_blast_v1" />
        </div>
      </div>

      {/* Main Full-Height Play Area */}
      <div className="flex-1 w-full min-h-0 flex flex-col items-center justify-center p-2 sm:p-4 overflow-hidden">
        {/* Floating Combo Indicator */}
        <AnimatePresence>
          {comboText && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: -16 }}
              animate={{ scale: 1.08, opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="mb-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 text-slate-950 font-black text-xs tracking-wide shadow-[0_0_24px_rgba(251,191,36,0.5)] flex items-center gap-1.5"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              <Sparkles className="w-4 h-4" />
              {comboText}
            </motion.div>
          )}
        </AnimatePresence>

        {/* 8x8 Block Grid with Rich Slate/Plum Backdrop & FX Canvas Overlay */}
        <div
          ref={boardContainerRef}
          onMouseLeave={() => setHoverCell(null)}
          className="relative w-full max-w-[360px] aspect-square p-2 rounded-3xl transition-shadow"
          style={{
            background: "linear-gradient(155deg, rgba(35, 25, 62, 0.96) 0%, rgba(15, 13, 28, 0.98) 100%)",
            border: "1.5px solid rgba(196, 181, 253, 0.22)",
            boxShadow:
              "0 24px 60px rgba(0, 0, 0, 0.65), 0 0 40px rgba(124, 58, 237, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.14)",
          }}
        >
          <div className="w-full h-full grid grid-cols-8 gap-1">
            {grid.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const key = `${rIdx}-${cIdx}`;
                const isPreview = previewState.cells.has(key);
                const isClearingPreview =
                  previewState.clearRows.has(rIdx) || previewState.clearCols.has(cIdx);
                const blockStyle = cell
                  ? getGlossyBlockStyle(cell, "board")
                  : isPreview
                  ? {
                      background: previewState.valid
                        ? `${previewState.color}38`
                        : "rgba(244, 63, 94, 0.22)",
                      border: `2px solid ${previewState.valid ? previewState.color : "#fb7185"}`,
                      boxShadow: previewState.valid
                        ? `0 0 14px ${previewState.color}99, inset 0 0 10px ${previewState.color}55`
                        : "0 0 12px rgba(244, 63, 94, 0.6)",
                    }
                  : isClearingPreview
                  ? {
                      background: "linear-gradient(145deg, rgba(251, 191, 36, 0.22), rgba(245, 158, 11, 0.12))",
                      border: "1px solid rgba(251, 191, 36, 0.5)",
                      boxShadow: "inset 0 0 10px rgba(251, 191, 36, 0.25)",
                    }
                  : {
                      background: "linear-gradient(145deg, rgba(17, 13, 32, 0.88), rgba(27, 21, 46, 0.72))",
                      border: "1px solid rgba(167, 139, 250, 0.11)",
                      boxShadow: "inset 0 2px 4px rgba(0, 0, 0, 0.4)",
                    };

                return (
                  <div
                    key={key}
                    onClick={() => handleCellClick(rIdx, cIdx)}
                    onMouseEnter={() => setHoverCell({ r: rIdx, c: cIdx })}
                    onPointerEnter={() => setHoverCell({ r: rIdx, c: cIdx })}
                    className={`relative w-full h-full rounded-lg transition-all duration-150 cursor-pointer overflow-hidden ${
                      isClearingPreview && cell ? "ring-2 ring-amber-300/80" : ""
                    }`}
                    style={blockStyle}
                  >
                    {/* Subtle corner gloss highlight on filled blocks */}
                    {cell && (
                      <>
                        <div
                          className="absolute inset-x-1 top-[2px] h-[34%] rounded-full pointer-events-none"
                          style={{
                            background:
                              "linear-gradient(180deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.06) 100%)",
                          }}
                        />
                        <div
                          className="absolute top-[4px] left-[4px] w-1.5 h-1.5 rounded-full pointer-events-none"
                          style={{ background: "rgba(255, 255, 255, 0.75)" }}
                        />
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* HiDPI Overlay Canvas for Particles, Line-Sweep Flash & COMBO ×N! Popup */}
          <canvas
            ref={fxCanvasRef}
            width={360}
            height={360}
            className="absolute inset-0 w-full h-full pointer-events-none rounded-3xl z-10"
          />
        </div>

        {/* Bottom Pieces Selector Area */}
        <div
          className="w-full max-w-[360px] flex items-center justify-around gap-2 mt-4 px-2 py-3 rounded-2xl shrink-0"
          style={{
            background: "linear-gradient(160deg, rgba(26, 19, 46, 0.85), rgba(13, 11, 24, 0.9))",
            border: "1px solid rgba(196, 181, 253, 0.16)",
            boxShadow: "0 12px 30px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
          }}
        >
          {pieces.map((piece, pIdx) => {
            const isSelected = selectedPieceIndex === pIdx;
            return (
              <div
                key={piece.id}
                onClick={() => {
                  setSelectedPieceIndex(isSelected ? null : pIdx);
                  setHoverCell(null);
                }}
                className={`p-2 rounded-2xl transition-all cursor-pointer flex flex-col items-center justify-center ${
                  isSelected
                    ? "bg-amber-400/15 border-2 border-amber-400 scale-105 shadow-[0_0_20px_rgba(251,191,36,0.3)]"
                    : "hover:bg-white/5 border-2 border-transparent"
                }`}
              >
                <div
                  className="grid gap-1"
                  style={{
                    gridTemplateColumns: `repeat(${piece.shape[0].length}, minmax(0, 1fr))`,
                  }}
                >
                  {piece.shape.map((sRow, sR) =>
                    sRow.map((val, sC) => (
                      <div
                        key={`${sR}-${sC}`}
                        className="relative w-4 h-4 rounded-[4px] overflow-hidden"
                        style={
                          val === 1
                            ? getGlossyBlockStyle(piece.color, "tray")
                            : { backgroundColor: "transparent" }
                        }
                      >
                        {val === 1 && (
                          <div
                            className="absolute inset-x-[1.5px] top-[1px] h-[38%] rounded-full pointer-events-none"
                            style={{
                              background:
                                "linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 100%)",
                            }}
                          />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-violet-200/50 mt-2 text-center tracking-wide">
          Pick a block below and place it on the board. Fill a full line to blast it!
        </p>
      </div>

      {/* Game Over Screen Modal */}
      {gameState === "gameover" && (
        <div className="fixed inset-0 bg-[#090614]/85 backdrop-blur-md flex flex-col items-center justify-center p-6 z-[9990]">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-xs text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center mx-auto mb-4 shadow-[0_0_24px_rgba(251,191,36,0.2)]">
              <Grid3X3 className="w-8 h-8" />
            </div>

            <h2
              className="text-2xl font-black text-white mb-1 tracking-tight"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              No More Space!
            </h2>
            <p className="text-sm text-slate-400 mb-6">Clear lines faster next time</p>

            <div className="bg-[#141024] border border-violet-300/15 rounded-2xl p-4 mb-6 shadow-inner">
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

      {/* Start Game Modal - At Root Level */}
      {gameState === "start" && (
        <GameLoginModal
          gameTitle="Block Blast"
          onStart={handleStartGame}
        />
      )}
    </div>
  );
}
