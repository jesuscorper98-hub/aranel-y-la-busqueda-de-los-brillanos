import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Subtitles, Sun, Sparkles, Save, Play } from 'lucide-react';
import type { DeviceKind, GameSettings, SaveData } from '../game/types';

interface TitleOverlayProps {
  visible: boolean;
  savedGame: SaveData | null;
  settings: GameSettings;
  deviceKind: DeviceKind;
  onChangeSettings: (next: GameSettings) => void;
  onStartNewGame: () => void;
  onLoadGame: (save: SaveData) => void;
  onRequestLandscapeLock: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  visible,
  savedGame,
  settings,
  deviceKind,
  onChangeSettings,
  onStartNewGame,
  onLoadGame,
  onRequestLandscapeLock,
}) => {
  const [step, setStep] = useState<'hero' | 'setup'>('hero');
  const [selectedMode, setSelectedMode] = useState<'new' | 'load'>(savedGame ? 'load' : 'new');

  useEffect(() => {
    setSelectedMode(savedGame ? 'load' : 'new');
  }, [savedGame]);

  useEffect(() => {
    if (!visible) {
      setStep('hero');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (step === 'hero' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        onRequestLandscapeLock();
        setStep('setup');
      } else if (step === 'setup' && e.code === 'Escape') {
        e.preventDefault();
        setStep('hero');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, step, onRequestLandscapeLock]);

  if (!visible) return null;

  const isCompact = deviceKind === 'mobile';

  const handleLaunch = () => {
    onRequestLandscapeLock();
    if (selectedMode === 'load' && savedGame) {
      onLoadGame(savedGame);
    } else {
      onStartNewGame();
    }
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-6 py-5 sm:px-10 sm:py-7">
      {/* Subtle top and bottom scrims for crisp title and hint legibility */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-56"
        style={{
          background:
            'linear-gradient(180deg, rgba(10, 14, 24, 0.82) 0%, rgba(10, 14, 24, 0.38) 65%, rgba(10, 14, 24, 0) 100%)',
        }}
      />
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-36"
        style={{
          background:
            'linear-gradient(0deg, rgba(10, 14, 24, 0.72) 0%, rgba(10, 14, 24, 0.28) 55%, rgba(10, 14, 24, 0) 100%)',
        }}
      />

      {step === 'hero' ? (
        <>
          {/* Upper negative-space title lockup */}
          <div className="relative z-10 flex flex-col items-center text-center">
            {/* Custom inline SVG fantasy crest emblem */}
            <svg
              viewBox="0 0 180 42"
              className={isCompact ? 'h-7 w-32 mb-1' : 'h-9 w-40 mb-1.5'}
              aria-hidden="true"
            >
              <path
                d="M14 21 H68 M112 21 H166"
                stroke="#e7c572"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.85"
              />
              <polygon
                points="90,4 102,21 90,38 78,21"
                fill="#4ce8ff"
                stroke="#e7c572"
                strokeWidth="2"
              />
              <polygon points="90,11 96,21 90,31 84,21" fill="#ffd257" />
              <circle cx="68" cy="21" r="2.5" fill="#e7c572" />
              <circle cx="112" cy="21" r="2.5" fill="#e7c572" />
            </svg>

            <h1
              className={`font-display font-extrabold tracking-[0.06em] text-[#fff6df] hud-text-shadow max-w-3xl text-balance ${
                isCompact ? 'text-2xl leading-tight' : 'text-4xl md:text-5xl leading-tight'
              }`}
            >
              ARANEL Y LA BÚSQUEDA DE LOS BRILLANOS
            </h1>
          </div>

          {/* Lower action cluster positioned over calm foreground ground */}
          <div className="relative z-10 flex flex-col items-center gap-3 pb-1">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onRequestLandscapeLock();
                setStep('setup');
              }}
              className={`pointer-events-auto fantasy-btn-primary font-display rounded-lg font-bold tracking-[0.12em] whitespace-nowrap cursor-pointer ${
                isCompact ? 'px-7 py-2.5 text-sm' : 'px-10 py-3.5 text-lg'
              }`}
            >
              EMPEZAR PARTIDA
            </button>

            <p className="text-xs sm:text-sm text-[#e6dfd1]/90 hud-text-shadow tracking-wide">
              {deviceKind === 'desktop'
                ? 'WASD Mover · Ratón Cámara · Clic Espada / Báculo · Espacio Saltar · C Agacharse · P Pausa'
                : 'Joysticks Táctiles · ZR Espada · X Saltar · ○ Agacharse · □ Báculo · OPTIONS Pausa'}
            </p>
          </div>
        </>
      ) : (
        /* Pre-game Save Selection & Quick Settings Modal */
        <div className="relative z-20 m-auto w-full max-w-xl pointer-events-auto">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="setup-dialog-title"
            className="fantasy-panel rounded-xl p-5 sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-[#e7c572]/25 pb-3">
              <h2
                id="setup-dialog-title"
                className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f9e7bc]"
              >
                Preparar Aventura
              </h2>
              <button
                type="button"
                onClick={() => setStep('hero')}
                className="fantasy-btn-secondary rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                Volver (○)
              </button>
            </div>

            {/* Save Slot vs New Game */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedMode('new')}
                className={`text-left rounded-lg p-3.5 border transition-colors cursor-pointer ${
                  selectedMode === 'new'
                    ? 'bg-[#9f1c24]/30 border-[#e7c572] text-[#fff8e7]'
                    : 'bg-[#171c28]/80 border-[#e7c572]/20 text-[#cfc7b8] hover:border-[#e7c572]/50'
                }`}
              >
                <div className="flex items-center gap-2 font-display text-sm font-bold tracking-wide">
                  <Sparkles className="h-4 w-4 text-[#ffd257]" aria-hidden="true" />
                  <span>Nueva Partida</span>
                </div>
                <p className="mt-1 text-xs text-[#cbc3b4]">
                  Inicia desde el Prólogo en el Santuario junto a Nadia.
                </p>
              </button>

              <button
                type="button"
                disabled={!savedGame}
                onClick={() => savedGame && setSelectedMode('load')}
                className={`text-left rounded-lg p-3.5 border transition-colors ${
                  !savedGame
                    ? 'bg-[#131722]/60 border-white/10 text-[#7d8494] cursor-not-allowed'
                    : selectedMode === 'load'
                    ? 'bg-[#1b4a5e]/40 border-[#58f0ff] text-[#fff8e7] cursor-pointer'
                    : 'bg-[#171c28]/80 border-[#e7c572]/20 text-[#cfc7b8] hover:border-[#58f0ff]/60 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2 font-display text-sm font-bold tracking-wide">
                  <Save className="h-4 w-4 text-[#58f0ff]" aria-hidden="true" />
                  <span>Cargar Partida</span>
                </div>
                {savedGame ? (
                  <p className="mt-1 text-xs text-[#d6e4eb] tabular-nums">
                    {savedGame.actTitle} · {savedGame.brillanos} Brillanos
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[#7d8494]">No hay partida guardada todavía.</p>
                )}
              </button>
            </div>

            {/* Quick Settings (Brightness, Music, Subtitles) */}
            <div className="mt-4 space-y-3 border-t border-[#e7c572]/20 pt-4">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="setup-brightness"
                  className="flex items-center gap-2 text-sm font-medium text-[#efe6d2]"
                >
                  <Sun className="h-4 w-4 text-[#e7c572]" aria-hidden="true" />
                  <span>Brillo</span>
                </label>
                <div className="flex items-center gap-3 w-48 sm:w-56">
                  <input
                    id="setup-brightness"
                    type="range"
                    min={0.6}
                    max={1.8}
                    step={0.05}
                    value={settings.brightness}
                    onChange={(e) =>
                      onChangeSettings({ ...settings, brightness: parseFloat(e.target.value) })
                    }
                    className="fantasy-slider w-full"
                  />
                  <span className="w-11 text-right text-xs font-medium text-[#e7c572] tabular-nums">
                    {Math.round(settings.brightness * 100)}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-sm font-medium text-[#efe6d2]">
                  {settings.musicEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#e7c572]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#9ea6b5]" aria-hidden="true" />
                  )}
                  <span>Música y sonido</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.musicEnabled}
                  onClick={() =>
                    onChangeSettings({ ...settings, musicEnabled: !settings.musicEnabled })
                  }
                  className={`rounded-md px-4 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    settings.musicEnabled
                      ? 'bg-[#224d3b] border-[#5ee6a8]/60 text-[#e9fff5]'
                      : 'bg-[#1e2330] border-white/15 text-[#aeb5c2]'
                  }`}
                >
                  {settings.musicEnabled ? 'Activada' : 'Desactivada'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-sm font-medium text-[#efe6d2]">
                  <Subtitles className="h-4 w-4 text-[#e7c572]" aria-hidden="true" />
                  <span>Subtítulos</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.subtitlesEnabled}
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      subtitlesEnabled: !settings.subtitlesEnabled,
                    })
                  }
                  className={`rounded-md px-4 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    settings.subtitlesEnabled
                      ? 'bg-[#224d3b] border-[#5ee6a8]/60 text-[#e9fff5]'
                      : 'bg-[#1e2330] border-white/15 text-[#aeb5c2]'
                  }`}
                >
                  {settings.subtitlesEnabled ? 'Activados' : 'Desactivados'}
                </button>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleLaunch();
                }}
                className="fantasy-btn-primary font-display flex items-center justify-center gap-2 w-full sm:w-auto rounded-lg px-7 py-3 text-sm sm:text-base font-bold tracking-wider whitespace-nowrap cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>EMPEZAR A JUGAR</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
