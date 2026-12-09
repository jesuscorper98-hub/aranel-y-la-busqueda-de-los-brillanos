import React from 'react';
import { RotateCcw, Compass, LogOut } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface OutcomeModalProps {
  hud: HudSnapshot;
  onRetry: () => void;
  onContinueExploring: () => void;
  onExitToMenu: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  hud,
  onRetry,
  onContinueExploring,
  onExitToMenu,
}) => {
  if (hud.phase !== 'gameover' && hud.phase !== 'act1_complete') return null;

  const isVictory = hud.phase === 'act1_complete';
  const mins = Math.floor(hud.elapsedSeconds / 60);
  const secs = hud.elapsedSeconds % 60;
  const timeFormatted = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-title"
      className="fixed inset-0 z-40 flex items-center justify-center px-4"
      style={{ backgroundColor: 'rgba(6, 8, 14, 0.8)' }}
    >
      <div className="fantasy-panel w-full max-w-md rounded-xl p-6 text-center">
        <h2
          id="outcome-title"
          className={`font-display text-2xl font-bold tracking-wider ${
            isVictory ? 'text-[#ffe082]' : 'text-[#ff7b7b]'
          }`}
        >
          {isVictory ? 'ACTO I · REGIÓN DEL ALBA COMPLETADA' : 'HAS CAÍDO EN COMBATE'}
        </h2>

        <p className="mt-2 text-sm text-[#d6cebf] leading-relaxed">
          {isVictory
            ? 'Has reunido las 2 Llaves Rúnicas, bajado el Puente Norte, superado el Santuario de Prueba venciendo al Centinela Korvak y hallado el rastro de Nadia en el Mirador.'
            : 'Los siervos de Drevon te han superado. Levántate de nuevo y defiende los Brillanos.'}
        </p>

        {isVictory && hud.nextChapterHint && (
          <div className="mt-3 rounded-lg border border-[#62f2ff]/35 bg-[#101c2c]/90 px-3.5 py-2.5 text-xs leading-relaxed text-[#aeeeff]">
            {hud.nextChapterHint}
          </div>
        )}

        <div className="mt-5 grid grid-cols-3 gap-2.5 border-y border-[#e7c572]/20 py-4">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#b6afa0]">Brillanos</div>
            <div className="mt-0.5 font-display text-xl font-bold text-[#62f2ff] tabular-nums">
              {hud.brillanos}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#b6afa0]">Enemigos</div>
            <div className="mt-0.5 font-display text-xl font-bold text-[#ffd257] tabular-nums">
              {hud.defeatedEnemies}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#b6afa0]">Tiempo</div>
            <div className="mt-0.5 font-display text-xl font-bold text-[#f7f0e1] tabular-nums">
              {timeFormatted}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
          {isVictory ? (
            <button
              type="button"
              data-start="true"
              onClick={onContinueExploring}
              className="fantasy-btn-primary font-display flex items-center justify-center gap-2 w-full sm:w-auto rounded-lg px-5 py-2.5 text-sm font-bold tracking-wider cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Seguir Explorando</span>
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRetry}
              className="fantasy-btn-primary font-display flex items-center justify-center gap-2 w-full sm:w-auto rounded-lg px-6 py-2.5 text-sm font-bold tracking-wider cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reintentar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExitToMenu}
            className="fantasy-btn-secondary flex items-center justify-center gap-1.5 w-full sm:w-auto rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Menú Principal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
