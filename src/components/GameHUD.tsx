import React from 'react';
import { Volume2, VolumeX, Pause, FastForward } from 'lucide-react';
import type { GameSettings, HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  settings: GameSettings;
  showTouchControls: boolean;
  onTogglePause: () => void;
  onToggleMusic: () => void;
  onSkipCinematic: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  settings,
  showTouchControls,
  onTogglePause,
  onToggleMusic,
  onSkipCinematic,
}) => {
  if (hud.phase === 'title') return null;

  const totalHearts = 5;
  const hpPerHeart = hud.playerMaxHp / totalHearts;
  const isPlaying = hud.phase === 'prologue_battle' || hud.phase === 'act1_playing';
  const drevonPct = Math.max(0, Math.min(100, (hud.drevonHp / Math.max(1, hud.drevonMaxHp)) * 100));

  const speakerColor =
    hud.subtitle?.accent === 'violet'
      ? 'text-[#d98aff]'
      : hud.subtitle?.accent === 'cyan'
      ? 'text-[#6ceeff]'
      : hud.subtitle?.accent === 'crimson'
      ? 'text-[#ff7878]'
      : 'text-[#f2cc70]';

  return (
    <>
      {/* Narrative Black Transition Overlay */}
      {hud.blackFadeOpacity > 0.01 && (
        <div
          className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center px-8 text-center transition-opacity duration-200"
          style={{
            backgroundColor: `rgba(5, 7, 12, ${hud.blackFadeOpacity.toFixed(3)})`,
          }}
        >
          {hud.narrativeOverlayText && (
            <p className="font-display max-w-2xl text-lg sm:text-2xl leading-relaxed tracking-wide text-[#f6ebd0]">
              {hud.narrativeOverlayText}
            </p>
          )}
        </div>
      )}

      {/* Main Non-Blocking HUD Layer */}
      <div className="fixed inset-0 z-25 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
        {/* Top Row: Vitality + Brillanos (Left), Objective + Boss Bar (Center), Utility Icons (Right) */}
        <div className="flex items-start justify-between gap-3">
          {/* Top-Left Cluster: Aranel Vitality Sockets & Brillanos Count */}
          {isPlaying ? (
            <div
              className="rounded-lg px-3.5 py-2.5 border border-[#e7c572]/35"
              style={{ backgroundColor: 'rgba(13, 17, 26, 0.78)' }}
            >
              <div className="flex items-center gap-1.5" aria-label={`Salud ${hud.playerHp} de ${hud.playerMaxHp}`}>
                {Array.from({ length: totalHearts }).map((_, idx) => {
                  const fullThreshold = (idx + 1) * hpPerHeart;
                  const halfThreshold = idx * hpPerHeart + hpPerHeart * 0.45;
                  const state =
                    hud.playerHp >= fullThreshold
                      ? 'full'
                      : hud.playerHp >= halfThreshold
                      ? 'half'
                      : 'empty';
                  return (
                    <svg
                      key={idx}
                      viewBox="0 0 24 24"
                      className="h-5 w-5 sm:h-6 sm:w-6"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 21s-7.5-4.7-9.6-9.2C.9 8.5 2.7 4.8 6.3 4.3c2.2-.3 4.2.9 5.7 2.8 1.5-1.9 3.5-3.1 5.7-2.8 3.6.5 5.4 4.2 3.9 7.5C19.5 16.3 12 21 12 21z"
                        fill={
                          state === 'full'
                            ? '#d92b36'
                            : state === 'half'
                            ? '#a3303a'
                            : 'rgba(28, 32, 44, 0.9)'
                        }
                        stroke="#e7c572"
                        strokeWidth="1.6"
                      />
                      {state === 'full' && (
                        <path
                          d="M7.2 7.5c1-1.2 2.4-1.2 3.4-.3"
                          stroke="#ffadb2"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          fill="none"
                        />
                      )}
                    </svg>
                  );
                })}
                <span className="ml-1.5 text-xs font-semibold text-[#f5ecd9] tabular-nums">
                  {hud.playerHp}
                </span>
              </div>

              <div className="mt-1.5 flex items-center gap-3 text-xs text-[#e3dac7]">
                <div className="flex items-center gap-1.5">
                  {/* Brillano Crystal SVG matching 3D pickup */}
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <polygon
                      points="12,2 19,12 12,22 5,12"
                      fill="#56f0ff"
                      stroke="#ffd257"
                      strokeWidth="1.8"
                    />
                    <polygon points="12,6 15.5,12 12,18 8.5,12" fill="#ffd257" />
                  </svg>
                  <span className="font-semibold text-[#fff5d6] tabular-nums">{hud.brillanos}</span>
                  <span className="text-[#c9c1b2]">Brillanos</span>
                </div>

                {hud.isCrouching && (
                  <>
                    <span aria-hidden="true" className="text-[#e7c572]/60">·</span>
                    <span className="text-[#78e8ff] font-medium">Agachado</span>
                  </>
                )}
                {hud.isLockedOn && (
                  <>
                    <span aria-hidden="true" className="text-[#e7c572]/60">·</span>
                    <span className="text-[#ffd257] font-medium">Fijado</span>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div />
          )}

          {/* Top-Center: Active Objective & Boss Health Bar */}
          <div className="flex flex-col items-center gap-1.5 max-w-md text-center">
            {hud.objectiveTitle && (
              <div
                className="rounded-lg px-3.5 py-1 border border-[#e7c572]/30"
                style={{ backgroundColor: 'rgba(13, 17, 26, 0.74)' }}
              >
                <div className="font-display text-xs sm:text-[13px] font-bold tracking-wider text-[#f5de9f]">
                  {hud.objectiveTitle}
                </div>
                <div className="text-[11px] text-[#dfd7c6] tabular-nums">
                  {hud.objectiveDetail}
                </div>
              </div>
            )}

            {hud.showBossBar && (
              <div
                className="w-60 sm:w-72 rounded-lg px-3 py-1.5 border border-[#b45eff]/45"
                style={{ backgroundColor: 'rgba(18, 12, 28, 0.84)' }}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-display font-bold tracking-wider text-[#e2a8ff]">
                    DREVON · SEÑOR DRACÓNIDO
                  </span>
                  <span className="text-[#d6c2e8] tabular-nums">{Math.round(drevonPct)}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-sm bg-[#231833] border border-[#b45eff]/35">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${drevonPct}%`,
                      background: 'linear-gradient(90deg, #7c2ae8 0%, #c85aff 100%)',
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Top-Right Utility Buttons (above floating touch-zone catcher so taps never spawn joysticks) */}
          <div
            data-touch-button="true"
            className="relative z-30 flex items-center gap-2 pointer-events-auto"
          >
            {hud.canSkipCinematic && (
              <button
                type="button"
                data-touch-button="true"
                tabIndex={-1}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSkipCinematic();
                }}
                className="fantasy-btn-secondary flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Saltar</span>
              </button>
            )}

            <button
              type="button"
              data-touch-button="true"
              tabIndex={-1}
              aria-label={settings.musicEnabled ? 'Silenciar música' : 'Activar música'}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMusic();
              }}
              className="fantasy-btn-secondary flex h-9 w-9 items-center justify-center rounded-md cursor-pointer"
            >
              {settings.musicEnabled ? (
                <Volume2 className="h-4 w-4 text-[#e7c572]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#9ea6b5]" aria-hidden="true" />
              )}
            </button>

            {isPlaying && (
              <button
                type="button"
                data-touch-button="true"
                tabIndex={-1}
                aria-label="Abrir menú OPTIONS y pausa"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePause();
                }}
                className="fantasy-btn-secondary flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold tracking-wider whitespace-nowrap cursor-pointer"
              >
                <Pause className="h-3.5 w-3.5 text-[#e7c572]" aria-hidden="true" />
                <span>OPTIONS</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Area: Subtitles + Desktop Control Hint */}
        <div className="flex flex-col items-center gap-2 pb-1">
          {hud.subtitle && (
            <div
              data-testid="cinematic-subtitle"
              className={`rounded-lg px-3 py-1.5 text-center border border-[#e7c572]/35 ${
                showTouchControls ? 'max-w-[38%] sm:max-w-[44%] mb-1' : 'max-w-xl'
              }`}
              style={{ backgroundColor: 'rgba(10, 12, 20, 0.86)' }}
            >
              {hud.subtitle.speaker && (
                <span className={`font-display text-xs font-bold tracking-widest mr-2 ${speakerColor}`}>
                  {hud.subtitle.speaker}:
                </span>
              )}
              <span className="text-xs sm:text-sm text-[#f7f2e8] leading-snug">
                {hud.subtitle.text}
              </span>
            </div>
          )}

          {!showTouchControls && isPlaying && (
            <div
              className="rounded-md px-3.5 py-1 text-[11px] sm:text-xs text-[#f2ebd9] tracking-wide"
              style={{ backgroundColor: 'rgba(10, 13, 22, 0.64)' }}
            >
              WASD Mover · Arrastrar Ratón Cámara · Clic Izq / J Espada · Clic Der / K Báculo · E Especial · Espacio Saltar · C Agacharse · Shift Fijar · P Pausa
            </div>
          )}
        </div>
      </div>
    </>
  );
};
