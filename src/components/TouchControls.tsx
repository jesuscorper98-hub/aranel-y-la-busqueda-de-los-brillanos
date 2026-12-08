import React, { useRef, useState } from 'react';
import type { ActionButtonName, DeviceKind, TouchInputState } from '../game/types';

interface TouchControlsProps {
  visible: boolean;
  deviceKind: DeviceKind;
  isCrouching: boolean;
  isLockedOn: boolean;
  onJoystickChange: (partial: Partial<TouchInputState>) => void;
  onAction: (action: ActionButtonName) => void;
  onOpenOptions: () => void;
}

interface VirtualJoystickProps {
  label: string;
  size: number;
  onChange: (x: number, y: number) => void;
}

const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ label, size, onChange }) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = size * 0.36;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxRadius, dy / maxRadius);
  };

  return (
    <div
      ref={baseRef}
      role="slider"
      aria-label={label}
      aria-valuenow={0}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        pointerIdRef.current = null;
        setKnob({ x: 0, y: 0 });
        onChange(0, 0);
      }}
      onPointerCancel={() => {
        pointerIdRef.current = null;
        setKnob({ x: 0, y: 0 });
        onChange(0, 0);
      }}
      className="pointer-events-auto relative rounded-full border border-[#e7c572]/45 touch-none select-none flex items-center justify-center"
      style={{
        width: size,
        height: size,
        backgroundColor: 'rgba(14, 18, 28, 0.56)',
      }}
    >
      <div className="pointer-events-none h-2 w-2 rounded-full bg-[#e7c572]/40" />
      <div
        className="pointer-events-none absolute rounded-full border border-[#f5dc96]"
        style={{
          width: size * 0.42,
          height: size * 0.42,
          backgroundColor: 'rgba(231, 197, 114, 0.32)',
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
      />
    </div>
  );
};

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  deviceKind,
  isCrouching,
  isLockedOn,
  onJoystickChange,
  onAction,
  onOpenOptions,
}) => {
  if (!visible) return null;

  const isTablet = deviceKind === 'tablet';
  const stickSize = isTablet ? 112 : 88;
  const btnSize = isTablet ? 'h-12 w-12 text-base' : 'h-10 w-10 text-sm';

  return (
    <div
      data-testid="touch-controls"
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-3 py-2.5 sm:p-5"
    >
      {/* Top Shoulder Triggers: ZL (Left) · ZR (Right), cleanly offset below corner HUD */}
      <div className="flex items-center justify-between pt-14 sm:pt-16">
        <button
          type="button"
          aria-label="ZL Fijar objetivo"
          onPointerDown={(e) => {
            e.preventDefault();
            onAction('focus');
          }}
          className={`pointer-events-auto rounded-lg px-3.5 py-1.5 font-display text-[11px] sm:text-xs font-bold tracking-wider border touch-none ${
            isLockedOn
              ? 'bg-[#b58724]/90 border-[#fff0b8] text-[#111]'
              : 'bg-[#121726]/82 border-[#e7c572]/50 text-[#f3e6c8]'
          }`}
        >
          ZL · FIJAR
        </button>

        <button
          type="button"
          aria-label="ZR Atacar con espada"
          onPointerDown={(e) => {
            e.preventDefault();
            onAction('attackSword');
          }}
          className="pointer-events-auto rounded-lg px-3.5 py-1.5 font-display text-[11px] sm:text-xs font-bold tracking-wider bg-[#9f1c24]/92 border border-[#f5d37d] text-[#fff8e7] touch-none"
        >
          ZR · ESPADA
        </button>
      </div>

      {/* Bottom Flanks: Left Move Joystick · Right Camera Joystick + PlayStation Face Diamond */}
      <div className="flex items-end justify-between pb-1">
        {/* Left Joystick: Move Aranel */}
        <div className="flex flex-col items-center gap-1">
          <VirtualJoystick
            label="Joystick izquierdo mover a Aranel"
            size={stickSize}
            onChange={(x, y) => onJoystickChange({ moveX: x, moveY: y })}
          />
          <span className="text-[10px] tracking-wider text-[#e9dfc9]/80 hud-text-shadow">
            MOVER
          </span>
        </div>

        {/* Right Cluster: Camera Joystick + PlayStation Face Diamond (△, □, ○, ✕) */}
        <div className="flex items-end gap-4 sm:gap-6">
          <div className="flex flex-col items-center gap-1">
            <VirtualJoystick
              label="Joystick derecho rotar cámara 3D"
              size={Math.round(stickSize * 0.84)}
              onChange={(x, y) => onJoystickChange({ lookX: x, lookY: y })}
            />
            <span className="text-[10px] tracking-wider text-[#e9dfc9]/80 hud-text-shadow">
              CÁMARA
            </span>
          </div>

          {/* PlayStation-style 4-button diamond */}
          <div className="pointer-events-auto grid grid-cols-3 grid-rows-3 gap-1 items-center justify-items-center">
            <div />
            {/* Triangle (Top): Special */}
            <button
              type="button"
              aria-label="Triángulo ataque especial"
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('special');
              }}
              className={`${btnSize} rounded-full border border-[#5be6a8]/80 bg-[#121926]/85 text-[#6effbe] font-bold flex items-center justify-center touch-none active:scale-90`}
            >
              △
            </button>
            <div />

            {/* Square (Left): Staff Magic */}
            <button
              type="button"
              aria-label="Cuadrado ataque báculo mágico"
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('attackStaff');
              }}
              className={`${btnSize} rounded-full border border-[#ff94d2]/80 bg-[#121926]/85 text-[#ffa6db] font-bold flex items-center justify-center touch-none active:scale-90`}
            >
              □
            </button>
            <div />
            {/* Circle (Right): Crouch / Back */}
            <button
              type="button"
              aria-label="Círculo agacharse"
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('crouch');
              }}
              className={`${btnSize} rounded-full border font-bold flex items-center justify-center touch-none active:scale-90 ${
                isCrouching
                  ? 'border-[#ff7c7c] bg-[#9f1c24]/90 text-white'
                  : 'border-[#ff7c7c]/80 bg-[#121926]/85 text-[#ff8f8f]'
              }`}
            >
              ○
            </button>

            <div />
            {/* Cross X (Bottom): Jump / Select */}
            <button
              type="button"
              aria-label="Equis saltar"
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('jump');
              }}
              className={`${btnSize} rounded-full border border-[#6cc8ff]/85 bg-[#121926]/85 text-[#7cd2ff] font-bold flex items-center justify-center touch-none active:scale-90`}
            >
              ✕
            </button>
            <div />
          </div>
        </div>
      </div>
    </div>
  );
};
