import React, { useState } from 'react';
import { Play, Save, Sun, Volume2, VolumeX, Subtitles, Gamepad2, LogOut, Map } from 'lucide-react';
import { CAMPAIGN_ACTS } from '../game/rules';
import type { GameSettings } from '../game/types';

interface PauseModalProps {
  visible: boolean;
  settings: GameSettings;
  showTouchControls: boolean;
  currentActNumber: number;
  onResume: () => void;
  onSaveGame: () => boolean;
  onChangeSettings: (next: GameSettings) => void;
  onExitToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  visible,
  settings,
  showTouchControls,
  currentActNumber,
  onResume,
  onSaveGame,
  onChangeSettings,
  onExitToMenu,
}) => {
  const [saveNotice, setSaveNotice] = useState<string>('');
  const [showCampaign, setShowCampaign] = useState(false);

  if (!visible) return null;

  const handleSave = () => {
    const ok = onSaveGame();
    setSaveNotice(ok ? 'Partida guardada en este navegador.' : 'No se pudo guardar en este momento.');
    window.setTimeout(() => setSaveNotice(''), 2600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center px-4 py-4"
      style={{ backgroundColor: 'rgba(6, 8, 14, 0.78)' }}
    >
      <div className="fantasy-panel w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[#e7c572]/25 pb-3">
          <h2
            id="pause-modal-title"
            className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f8e6ba]"
          >
            PAUSA · OPTIONS
          </h2>
          <button
            type="button"
            onClick={() => setShowCampaign((v) => !v)}
            className="fantasy-btn-secondary flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <Map className="h-3.5 w-3.5 text-[#e7c572]" aria-hidden="true" />
            <span>{showCampaign ? 'Ajustes' : 'Campaña (7 Actos)'}</span>
          </button>
        </div>

        {showCampaign ? (
          <div className="mt-4 space-y-2.5">
            <p className="text-xs text-[#cfc7b8]">
              Estructura de campaña principal (60–65 h estimadas). Prólogo y arranque del Acto I jugables en este prototipo:
            </p>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {CAMPAIGN_ACTS.map((act) => {
                const isCurrent = act.id === currentActNumber;
                return (
                  <div
                    key={act.id}
                    className={`rounded-lg p-2.5 border ${
                      isCurrent
                        ? 'bg-[#9f1c24]/25 border-[#e7c572]/70'
                        : 'bg-[#151a26]/85 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="font-display text-[#f6e2b0]">
                        {act.code} · {act.title}
                      </span>
                      <span className="text-[#aeb5c2] tabular-nums">
                        {act.playable ? (isCurrent ? 'Actual' : 'Jugable') : act.estimatedHours}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#c8c0b1]">{act.summary}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* Quick Actions */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onResume}
                className="fantasy-btn-primary font-display flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold tracking-wider cursor-pointer whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Reanudar</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="fantasy-btn-secondary flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <Save className="h-4 w-4 text-[#58f0ff]" aria-hidden="true" />
                <span>Guardar Partida</span>
              </button>
            </div>

            {saveNotice && (
              <p
                role="status"
                className="mt-2.5 text-center text-xs font-medium text-[#7ff2c2]"
              >
                {saveNotice}
              </p>
            )}

            {/* Live Settings */}
            <div className="mt-4 space-y-3 border-t border-[#e7c572]/20 pt-4">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="pause-brightness"
                  className="flex items-center gap-2 text-sm text-[#efe6d2]"
                >
                  <Sun className="h-4 w-4 text-[#e7c572]" aria-hidden="true" />
                  <span>Brillo</span>
                </label>
                <div className="flex items-center gap-3 w-48">
                  <input
                    id="pause-brightness"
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
                  <span className="w-10 text-right text-xs text-[#e7c572] tabular-nums">
                    {Math.round(settings.brightness * 100)}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-[#efe6d2]">
                  {settings.musicEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#e7c572]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#9ea6b5]" aria-hidden="true" />
                  )}
                  <span>Música</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.musicEnabled}
                  onClick={() =>
                    onChangeSettings({ ...settings, musicEnabled: !settings.musicEnabled })
                  }
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                    settings.musicEnabled
                      ? 'bg-[#224d3b] border-[#5ee6a8]/60 text-[#e9fff5]'
                      : 'bg-[#1e2330] border-white/15 text-[#aeb5c2]'
                  }`}
                >
                  {settings.musicEnabled ? 'Activada' : 'Desactivada'}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-[#efe6d2]">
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
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                    settings.subtitlesEnabled
                      ? 'bg-[#224d3b] border-[#5ee6a8]/60 text-[#e9fff5]'
                      : 'bg-[#1e2330] border-white/15 text-[#aeb5c2]'
                  }`}
                >
                  {settings.subtitlesEnabled ? 'Activados' : 'Desactivados'}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-[#efe6d2]">
                  <Gamepad2 className="h-4 w-4 text-[#e7c572]" aria-hidden="true" />
                  <span>Controles táctiles</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showTouchControls}
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      forceTouchControls: !showTouchControls,
                    })
                  }
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                    showTouchControls
                      ? 'bg-[#224d3b] border-[#5ee6a8]/60 text-[#e9fff5]'
                      : 'bg-[#1e2330] border-white/15 text-[#aeb5c2]'
                  }`}
                >
                  {showTouchControls ? 'Visibles' : 'Ocultos'}
                </button>
              </div>
            </div>
          </>
        )}

        <div className="mt-5 flex justify-end border-t border-[#e7c572]/20 pt-3.5">
          <button
            type="button"
            onClick={onExitToMenu}
            className="fantasy-btn-secondary flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-[#f2b8b8] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Salir al Menú Principal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
