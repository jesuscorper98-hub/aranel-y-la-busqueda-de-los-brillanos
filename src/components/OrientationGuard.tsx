import React from 'react';

interface OrientationGuardProps {
  visible: boolean;
  onRequestLandscape: () => void;
}

export const OrientationGuard: React.FC<OrientationGuardProps> = ({
  visible,
  onRequestLandscape,
}) => {
  if (!visible) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="orientation-title"
      data-testid="orientation-blocker"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-8 text-center"
      style={{ backgroundColor: 'rgba(10, 12, 20, 0.97)' }}
    >
      <div className="fantasy-panel max-w-sm rounded-xl px-7 py-8">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-16 w-16 text-[#e7c572] animate-phone-rotate"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <rect x="18" y="8" width="28" height="48" rx="5" />
            <line x1="27" y1="49" x2="37" y2="49" strokeLinecap="round" />
            <circle cx="32" cy="14" r="1.5" fill="currentColor" stroke="none" />
          </svg>
        </div>

        <h2
          id="orientation-title"
          className="font-display text-xl font-bold tracking-wide text-[#f7e7c0]"
        >
          Gira tu dispositivo a horizontal
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#cfc6b4]">
          Aranel y la Búsqueda de los Brillanos requiere orientación horizontal (paisaje) para jugar. La partida permanece pausada hasta que gires la pantalla.
        </p>

        <button
          type="button"
          onClick={onRequestLandscape}
          className="fantasy-btn-primary mt-6 w-full rounded-lg px-5 py-3 text-sm font-semibold tracking-wide"
        >
          Intentar bloquear en horizontal
        </button>
      </div>
    </div>
  );
};
