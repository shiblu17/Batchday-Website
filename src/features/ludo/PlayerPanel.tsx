import React from 'react';
import { PlayerColor, COLOR_HEX } from './ludoData';
import LudoDice from './LudoDice';

interface PlayerPanelProps {
  color: PlayerColor;
  finished: number;
  isActive: boolean;
  diceValue: number;
  isRolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
  consecutiveSixes: number;
  noMoves: boolean;
  position: 'top' | 'bottom' | 'left' | 'right';
  playerType: 'human' | 'ai';
}

const PlayerPanel = ({
  color, finished, isActive, diceValue, isRolling, canRoll,
  onRoll, consecutiveSixes, noMoves, position, playerType
}: PlayerPanelProps) => {
  const isHorizontal = position === 'top' || position === 'bottom';

  // Helper for consistent mapping in our project
  const displayNames: Record<PlayerColor, string> = {
    red: 'Red',
    green: 'Green',
    yellow: 'Yellow',
    blue: 'Blue'
  };

  return (
    <div
      className={`relative flex items-center gap-3 transition-all duration-500 ${
        isHorizontal ? 'flex-row' : 'flex-col'
      } ${isActive ? 'scale-105' : 'scale-95 opacity-65'}`}
    >
      {/* Player info card - Royal velvet/glassmorphic design with crisp golden active ring */}
      <div 
        className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl backdrop-blur-md transition-all duration-300 border ${
          isHorizontal ? '' : 'flex-col text-center'
        } ${
          isActive
            ? 'ring-2 ring-amber-400/90 border-amber-300/80 shadow-[0_0_20px_rgba(251,191,36,0.45),0_8px_24px_rgba(0,0,0,0.45)]'
            : 'border-amber-200/15 shadow-[0_6px_18px_rgba(0,0,0,0.35)]'
        }`}
        style={{
          background: isActive
            ? `linear-gradient(135deg, rgba(46,26,15,0.92) 0%, ${COLOR_HEX[color]}40 100%)`
            : 'rgba(34, 19, 12, 0.78)',
          minWidth: isHorizontal ? '124px' : '96px',
        }}
      >
        <div 
          className={`w-5 h-5 rounded-full shadow-inner shrink-0 ${
            isActive ? 'ring-2 ring-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.7)]' : 'ring-1 ring-white/40'
          }`}
          style={{ 
            background: `radial-gradient(circle at 30% 30%, #fff 0%, ${COLOR_HEX[color]} 100%)` 
          }} 
        />
        <div className="flex flex-col">
          <span className={`font-display text-xs font-black uppercase tracking-wide ${isActive ? 'text-amber-100' : 'text-amber-100/80'}`}>
            {displayNames[color]}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px]">{playerType === 'human' ? '👤' : '🤖'}</span>
            <span className={`font-mono text-[10px] font-bold tracking-wider ${isActive ? 'text-amber-300' : 'text-amber-200/60'}`}>
              {finished}/4 DONE
            </span>
          </div>
        </div>
      </div>

      {/* Dice - Centered relative to the panel */}
      <div className="relative group">
        <LudoDice
          value={diceValue}
          color={color}
          isRolling={isActive && isRolling}
          canRoll={isActive && canRoll}
          onRoll={onRoll}
        />
        
        {/* Consecutive Sixes Indicator (🔥) */}
        {isActive && consecutiveSixes > 0 && (
          <div className="absolute -top-3 -right-3 flex items-center justify-center bg-[#2a170b] shadow-lg rounded-full px-1.5 py-0.5 border border-amber-400/70 animate-bounce">
            <span className="font-mono text-[10px] font-black text-amber-300">🔥 {consecutiveSixes}x6</span>
          </div>
        )}
      </div>

      {/* Passive indicator for "no moves" */}
      {isActive && noMoves && (
        <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 font-mono text-[10px] font-black tracking-widest text-amber-300/85 animate-pulse whitespace-nowrap">
          PASSING...
        </span>
      )}
    </div>
  );
};

export default PlayerPanel;
