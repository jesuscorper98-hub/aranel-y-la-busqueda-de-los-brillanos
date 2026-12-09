import React from 'react';
import { Volume2, VolumeX, Pause, FastForward, Shield, ShoppingBag, FlaskConical, Hand, KeyRound, Flame, Compass } from 'lucide-react';
import type { GameSettings, HudSnapshot } from '../game/types';
import { MinimapCompass } from './MinimapCompass';

interface GameHUDProps {
  hud: HudSnapshot;
  settings: GameSettings;
  showTouchControls: boolean;
  onTogglePause: () => void;
  onToggleMusic: () => void;
  onSkipCinematic: () => void;
  onOpenShop: () => void;
  onInteract: () => void;
  onUseElixir: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  settings,
  showTouchControls,
  onTogglePause,
  onToggleMusic,
  onSkipCinematic,
  onOpenShop,
  onInteract,
  onUseElixir,
}) => {
  if (hud.phase === 'title') return null;

  const totalHearts = Math.max(5, Math.round(hud.playerMaxHp / 20));
  const hpPerHeart = hud.playerMaxHp / totalHearts;
  const isPlaying = hud.phase === 'prologue_battle' || hud.phase === 'act1_playing';
  const drevonPct = Math.max(0, Math.min(100, (hud.drevonHp / Math.max(1, hud.drevonMaxHp)) * 100));
  const miniBossPct = Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));

  const speakerColor =
    hud.subtitle?.accent === 'violet'
      ? 'text-[#d98aff]'
      : hud.subtitle?.accent === 'cyan'
      ? 'text-[#6ceeff]'
      : hud.subtitle?.accent === 'crimson'
      ? 'text-[#ff7878]'
      : hud.subtitle?.accent === 'emerald'
      ? 'text-[#6effb2]'
      : 'text-[#f2cc70]';

  const timerPct = hud.activePuzzleTimer
    ? Math.max(0, Math.min(100, (hud.activePuzzleTimer.remaining / Math.max(1, hud.activePuzzleTimer.total)) * 100))
    : 0;
  const timerUrgent = Boolean(hud.activePuzzleTimer && hud.activePuzzleTimer.remaining <= 7);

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
        {/* Top Row: Vitality + Quest Log (Left), Objective + Timer + Boss Bar (Center), Utility + Minimap (Right) */}
        <div className="flex items-start justify-between gap-3">
          {/* Top-Left Cluster: Aranel Vitality Hearts, Brillanos & Compact Zelda Quest Log */}
          {isPlaying ? (
            <div className="flex flex-col items-start gap-1">
              <div
                className={`rounded-lg border border-[#e7c572]/35 ${
                  showTouchControls ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
                }`}
                style={{ backgroundColor: 'rgba(13, 17, 26, 0.8)' }}
              >
                <div className="flex items-center gap-1" aria-label={`Salud ${hud.playerHp} de ${hud.playerMaxHp}`}>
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
                        className="h-4 w-4 sm:h-5 sm:w-5"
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
                    {hud.playerHp}/{hud.playerMaxHp}
                  </span>
                </div>

                <div className="mt-1 flex items-center gap-2 text-xs text-[#e3dac7]">
                  <div className="flex items-center gap-1.5" data-testid="hud-brillanos-count">
                    {/* Gleaming Brillano Coin-Crystal Emblem */}
                    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                      <circle cx="12" cy="12" r="9.5" fill="#2c2414" stroke="#ffd257" strokeWidth="1.8" />
                      <polygon points="12,5 17,12 12,19 7,12" fill="#5ef0ff" />
                    </svg>
                    <span className="font-bold text-[#ffe58f] tabular-nums">{hud.brillanos}</span>
                    <span className="text-[#cfc6b4]">Brillanos</span>
                  </div>

                  {hud.elixirs > 0 && (
                    <>
                      <span aria-hidden="true" className="text-[#e7c572]/60">·</span>
                      <button
                        type="button"
                        data-touch-button="true"
                        tabIndex={-1}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onUseElixir();
                        }}
                        className="pointer-events-auto flex items-center gap-1 rounded border border-[#6effb2]/55 bg-[#122620]/90 px-1.5 py-0.5 text-[11px] font-semibold text-[#7cffbd] cursor-pointer"
                      >
                        <FlaskConical className="h-3 w-3" aria-hidden="true" />
                        <span>Q · x{hud.elixirs}</span>
                      </button>
                    </>
                  )}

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

              {/* Compact Open-World Act I Quest Log (Keys, Northern Bridge & South Side Quest) */}
              {hud.worldId === 'alba' && (
                <div
                  data-testid="hud-quest-log"
                  className="rounded-lg px-2 py-1 border border-[#e7c572]/30 text-[10px] sm:text-[11px] flex items-center whitespace-nowrap gap-1.5 sm:gap-2"
                  style={{ backgroundColor: 'rgba(13, 17, 26, 0.8)' }}
                >
                  <span className="flex items-center gap-1 text-[#ffe484] font-semibold tabular-nums">
                    <KeyRound className="h-3 w-3 text-[#ffd257] shrink-0" aria-hidden="true" />
                    Llaves {hud.runicKeysCount}/{hud.runicKeysTotal}
                  </span>
                  <span aria-hidden="true" className="text-[#e7c572]/45">·</span>
                  <span
                    className={`font-semibold ${
                      hud.act1Progress.bridgeLowered ? 'text-[#6ceeff]' : 'text-[#f0b464]'
                    }`}
                  >
                    Puente: {hud.act1Progress.bridgeLowered ? 'Bajado' : 'Alzado'}
                  </span>
                  <span aria-hidden="true" className="text-[#e7c572]/45">·</span>
                  <span className="flex items-center gap-1 text-[#72f5b4] font-semibold tabular-nums">
                    <Compass className="h-3 w-3 text-[#58f5a8] shrink-0" aria-hidden="true" />
                    Reliquias {hud.act1Progress.southQuestCompleted ? '✓' : `${hud.southRelicsCount}/${hud.southRelicsTotal}`}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div />
          )}

          {/* Top-Center: Active Objective, Timed Puzzle Bar & Boss / Mini-Boss Bars */}
          <div className="flex flex-col items-center gap-1.5 max-w-md text-center">
            {hud.objectiveTitle && !hud.showBossBar && (
              <div
                data-testid="hud-objective-card"
                className="rounded-lg px-3.5 py-1.5 border border-[#e7c572]/30"
                style={{ backgroundColor: 'rgba(13, 17, 26, 0.8)' }}
              >
                <div className="font-display text-xs sm:text-[13px] font-bold tracking-wider text-[#f5de9f]">
                  {hud.objectiveTitle}
                </div>
                <div className="text-[11px] text-[#dfd7c6] tabular-nums">
                  {hud.objectiveDetail}
                </div>
                {hud.worldId === 'alba' && !showTouchControls && hud.sideQuestSummary && (
                  <div className="mt-0.5 text-[10px] text-[#8ef0c0] tabular-nums">
                    {hud.sideQuestSummary}
                  </div>
                )}
              </div>
            )}

            {/* Urgent Timed 3-Torch Countdown Bar (Sector Oeste) */}
            {hud.activePuzzleTimer && isPlaying && (
              <div
                data-testid="puzzle-timer-bar"
                className={`w-60 sm:w-72 rounded-lg px-3 py-1.5 border ${
                  timerUrgent ? 'border-[#ff6b5c]' : 'border-[#ffae42]/75'
                }`}
                style={{ backgroundColor: 'rgba(28, 14, 10, 0.88)' }}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="flex items-center gap-1 font-display font-bold tracking-wider text-[#ffd08a]">
                    <Flame className="h-3.5 w-3.5 text-[#ff8838]" aria-hidden="true" />
                    {hud.activePuzzleTimer.label}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      timerUrgent ? 'text-[#ff786b]' : 'text-[#ffe6a3]'
                    }`}
                  >
                    {Math.ceil(hud.activePuzzleTimer.remaining)}s
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-sm bg-[#2a160c] border border-[#ff9d42]/40">
                  <div
                    className="h-full transition-all duration-100"
                    style={{
                      width: `${timerPct}%`,
                      background: timerUrgent
                        ? 'linear-gradient(90deg, #c92424 0%, #ff6b4a 100%)'
                        : 'linear-gradient(90deg, #d96b1c 0%, #ffd257 100%)',
                    }}
                  />
                </div>
              </div>
            )}

            {hud.showMiniBossBar && (
              <div
                data-testid="miniboss-bar"
                className="w-64 sm:w-80 rounded-lg px-3 py-1.5 border border-[#ff7e47]/65"
                style={{ backgroundColor: 'rgba(26, 12, 16, 0.88)' }}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-display font-bold tracking-wider text-[#ffba8c]">
                    {hud.bossName}
                  </span>
                  <span className="text-[#f5ded0] font-semibold tabular-nums">
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-sm bg-[#2b1418] border border-[#ff8652]/40">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${miniBossPct}%`,
                      background: 'linear-gradient(90deg, #b82222 0%, #ff8b3d 100%)',
                    }}
                  />
                </div>
              </div>
            )}

            {hud.showBossBar && (
              <div
                data-testid="drevon-boss-bar"
                className="w-64 sm:w-80 rounded-lg px-3 py-2 border"
                style={{
                  backgroundColor: 'rgba(18, 12, 28, 0.86)',
                  borderColor: hud.drevonShieldActive ? 'rgba(98, 242, 255, 0.6)' : 'rgba(255, 198, 92, 0.7)',
                }}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-display font-bold tracking-wider text-[#e9bdff]">
                    DREVON · FASE {hud.drevonPhase}/{hud.drevonTotalPhases}
                  </span>
                  <span className="text-[#e2d4f0] font-semibold tabular-nums">{Math.round(drevonPct)}%</span>
                </div>

                {/* 4-Phase Segmented Health Gauge */}
                <div className="relative h-2.5 w-full overflow-hidden rounded-sm bg-[#231833] border border-[#b45eff]/40">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${drevonPct}%`,
                      background: hud.drevonShieldActive
                        ? 'linear-gradient(90deg, #4b5c9e 0%, #6ce8ff 100%)'
                        : 'linear-gradient(90deg, #9c20d8 0%, #ff5c8a 100%)',
                    }}
                  />
                  {/* 4-Phase divider markers at 25%, 50%, 75% */}
                  <div className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-[#0b0814]/85" />
                  <div className="pointer-events-none absolute inset-y-0 left-2/4 w-px bg-[#0b0814]/85" />
                  <div className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-[#0b0814]/85" />
                </div>

                {/* Clear Shield / Wave Status Line */}
                <div
                  data-testid="drevon-shield-status"
                  className={`mt-1.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold ${
                    hud.drevonShieldActive ? 'text-[#7ef2ff]' : 'text-[#ffe07d]'
                  }`}
                >
                  {hud.drevonShieldActive ? (
                    <>
                      <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Escudo activo · Oleada {hud.drevonPhase}/4 ({hud.waveEnemiesRemaining}/{hud.waveEnemiesTotal} enemigos)
                      </span>
                    </>
                  ) : (
                    <span>¡Escudo roto! Ataca a Drevon ahora</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Top-Right Cluster: Utility Buttons + Compact Circular Minimap & Compass */}
          <div className="flex flex-col items-end gap-2">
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

              {isPlaying && (
                <button
                  type="button"
                  data-touch-button="true"
                  tabIndex={-1}
                  aria-label="Abrir Bazar de Brillanos"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenShop();
                  }}
                  className="fantasy-btn-secondary flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 py-2 text-xs font-semibold tracking-wider whitespace-nowrap cursor-pointer border-[#ffd257]/55"
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-[#ffd257]" aria-hidden="true" />
                  <span className="text-[#ffe89e]">BAZAR</span>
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

            {isPlaying && hud.minimap && (
              <MinimapCompass minimap={hud.minimap} compact={showTouchControls} />
            )}
          </div>
        </div>

        {/* Bottom Area: Contextual Interact Prompt + Subtitles + Desktop Control Hint */}
        <div className="flex flex-col items-center gap-2 pb-1">
          {hud.interactPrompt && isPlaying && (
            <button
              type="button"
              data-testid="interact-prompt"
              data-touch-button="true"
              tabIndex={-1}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.currentTarget.blur();
                onInteract();
              }}
              className="pointer-events-auto flex items-center gap-2 rounded-lg border border-[#6effb2]/75 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#eafff4] shadow-lg cursor-pointer"
              style={{ backgroundColor: 'rgba(12, 34, 28, 0.92)' }}
            >
              <Hand className="h-4 w-4 text-[#6effb2]" aria-hidden="true" />
              <span className="rounded bg-[#6effb2]/20 px-1.5 py-0.5 font-display text-[11px] font-bold text-[#7effbe]">
                {showTouchControls ? 'TOCAR' : 'F'}
              </span>
              <span>{hud.interactPrompt.label}</span>
            </button>
          )}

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
              WASD Mover · Clic Izq/J Espada · Clic Der/K Báculo · E Especial · Espacio Saltar · C Agacharse · F Interactuar · Q Elixir · B Bazar
            </div>
          )}
        </div>
      </div>
    </>
  );
};
