import React, { useEffect, useRef, useState } from 'react';
import { computeJoystickVector, resolveTouchJoystickZone } from '../game/rules';
import type { ActionButtonName, DeviceKind, InteractPromptState, TouchInputState } from '../game/types';

interface TouchControlsProps {
  visible: boolean;
  deviceKind: DeviceKind;
  isCrouching: boolean;
  isLockedOn: boolean;
  hasMinimap?: boolean;
  interactPrompt?: InteractPromptState | null;
  elixirs?: number;
  onJoystickChange: (partial: Partial<TouchInputState>) => void;
  onAction: (action: ActionButtonName) => void;
  onOpenOptions: () => void;
}

interface ActiveStickVisual {
  active: boolean;
  originX: number;
  originY: number;
  dx: number;
  dy: number;
}

const INACTIVE_STICK: ActiveStickVisual = {
  active: false,
  originX: 0,
  originY: 0,
  dx: 0,
  dy: 0,
};

function isTouchOnInteractiveControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('button, [data-touch-button="true"], [role="button"], input, a, select'));
}

function getTouchInteractLabel(prompt: InteractPromptState): string {
  switch (prompt.id) {
    case 'camp_merchant':
      return 'HABLAR · BRAM';
    case 'camp_explorer':
      return 'HABLAR · EXPLORADOR';
    case 'bridge_mechanism':
      return 'BAJAR PUENTE';
    case 'west_key_chest':
    case 'east_key_chest':
      return 'ABRIR COFRE';
    case 'east_walkway_switch':
      return 'BAJAR PASARELA';
    case 'north_sealed_door':
      return 'ABRIR PUERTA';
    default:
      return 'EXAMINAR';
  }
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  deviceKind,
  isCrouching,
  isLockedOn,
  hasMinimap = false,
  interactPrompt = null,
  elixirs = 0,
  onJoystickChange,
  onAction,
}) => {
  const leftPointerRef = useRef<{ id: number; originX: number; originY: number } | null>(null);
  const rightPointerRef = useRef<{ id: number; originX: number; originY: number } | null>(null);

  const [leftStick, setLeftStick] = useState<ActiveStickVisual>(INACTIVE_STICK);
  const [rightStick, setRightStick] = useState<ActiveStickVisual>(INACTIVE_STICK);

  const isTablet = deviceKind === 'tablet';
  const leftSize = isTablet ? 112 : 82;
  const rightSize = isTablet ? 98 : 72;
  const leftMaxRadius = leftSize * 0.42;
  const rightMaxRadius = rightSize * 0.42;
  const btnSize = isTablet ? 'h-12 w-12 text-base' : 'h-10 w-10 text-sm';

  // Reset active joysticks cleanly if controls hide (pause, title, portrait guard)
  useEffect(() => {
    if (!visible) {
      leftPointerRef.current = null;
      rightPointerRef.current = null;
      setLeftStick(INACTIVE_STICK);
      setRightStick(INACTIVE_STICK);
      onJoystickChange({ moveX: 0, moveY: 0, lookX: 0, lookY: 0 });
    }
  }, [visible, onJoystickChange]);

  if (!visible) return null;

  const handleZonePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Never activate a floating joystick when touching over ANY button or interactive control
    const startedOnButton = isTouchOnInteractiveControl(e.target);
    const zone = resolveTouchJoystickZone(e.clientX, window.innerWidth, startedOnButton);
    if (!zone) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active browser pointer
    }

    // Clamp visual ring center slightly inside viewport edges so the joystick ring never clips
    const margin = (zone === 'left' ? leftSize : rightSize) * 0.42;
    const clampedX = Math.max(margin, Math.min(window.innerWidth - margin, e.clientX));
    const clampedY = Math.max(margin, Math.min(window.innerHeight - margin, e.clientY));

    if (zone === 'left' && leftPointerRef.current === null) {
      leftPointerRef.current = { id: e.pointerId, originX: clampedX, originY: clampedY };
      setLeftStick({ active: true, originX: clampedX, originY: clampedY, dx: 0, dy: 0 });
      onJoystickChange({ moveX: 0, moveY: 0 });
    } else if (zone === 'right' && rightPointerRef.current === null) {
      rightPointerRef.current = { id: e.pointerId, originX: clampedX, originY: clampedY };
      setRightStick({ active: true, originX: clampedX, originY: clampedY, dx: 0, dy: 0 });
      onJoystickChange({ lookX: 0, lookY: 0 });
    }
  };

  const handleZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (leftPointerRef.current && leftPointerRef.current.id === e.pointerId) {
      const { originX, originY } = leftPointerRef.current;
      const vec = computeJoystickVector(originX, originY, e.clientX, e.clientY, leftMaxRadius);
      setLeftStick({ active: true, originX, originY, dx: vec.dx, dy: vec.dy });
      onJoystickChange({ moveX: vec.x, moveY: vec.y });
      return;
    }

    if (rightPointerRef.current && rightPointerRef.current.id === e.pointerId) {
      const { originX, originY } = rightPointerRef.current;
      const vec = computeJoystickVector(originX, originY, e.clientX, e.clientY, rightMaxRadius);
      setRightStick({ active: true, originX, originY, dx: vec.dx, dy: vec.dy });
      onJoystickChange({ lookX: vec.x, lookY: vec.y });
    }
  };

  const releasePointer = (pointerId: number) => {
    if (leftPointerRef.current && leftPointerRef.current.id === pointerId) {
      leftPointerRef.current = null;
      setLeftStick(INACTIVE_STICK);
      onJoystickChange({ moveX: 0, moveY: 0 });
    }
    if (rightPointerRef.current && rightPointerRef.current.id === pointerId) {
      rightPointerRef.current = null;
      setRightStick(INACTIVE_STICK);
      onJoystickChange({ lookX: 0, lookY: 0 });
    }
  };

  const renderFloatingStickRing = (
    stick: ActiveStickVisual,
    size: number,
    accentBorder: string,
    knobBg: string,
    label: string,
    testId: string
  ) => {
    if (!stick.active) return null;
    return (
      <div
        data-testid={testId}
        aria-label={label}
        className="pointer-events-none fixed rounded-full border-2 flex items-center justify-center"
        style={{
          width: size,
          height: size,
          left: stick.originX - size / 2,
          top: stick.originY - size / 2,
          borderColor: accentBorder,
          backgroundColor: 'rgba(14, 18, 28, 0.54)',
        }}
      >
        <div className="h-2 w-2 rounded-full bg-[#e7c572]/55" />
        <div
          className="absolute rounded-full border border-[#fff2c2]"
          style={{
            width: size * 0.42,
            height: size * 0.42,
            backgroundColor: knobBg,
            transform: `translate3d(${stick.dx}px, ${stick.dy}px, 0)`,
          }}
        />
      </div>
    );
  };

  return (
    <>
      {/* Full-Screen Empty-Space Floating Dual-Zone Catcher (z-15: strictly below all buttons!) */}
      <div
        data-testid="touch-joystick-surface"
        onPointerDown={handleZonePointerDown}
        onPointerMove={handleZonePointerMove}
        onPointerUp={(e) => releasePointer(e.pointerId)}
        onPointerCancel={(e) => releasePointer(e.pointerId)}
        className="fixed inset-0 z-15 pointer-events-auto touch-none select-none"
      >
        {/* Dynamic Floating Left Joystick (spawns wherever finger touches empty left half) */}
        {renderFloatingStickRing(
          leftStick,
          leftSize,
          'rgba(231, 197, 114, 0.85)',
          'rgba(231, 197, 114, 0.46)',
          'Joystick izquierdo mover a Aranel',
          'floating-left-joystick'
        )}

        {/* Dynamic Floating Right Camera Joystick (spawns wherever finger touches empty right half) */}
        {renderFloatingStickRing(
          rightStick,
          rightSize,
          'rgba(108, 224, 255, 0.85)',
          'rgba(108, 224, 255, 0.42)',
          'Joystick derecho rotar cámara 3D',
          'floating-right-joystick'
        )}
      </div>

      {/* Action Buttons & Subtle Resting Joystick Indicators (z-25: above touch catcher!) */}
      <div
        data-testid="touch-controls"
        className="fixed inset-0 z-25 pointer-events-none flex flex-col justify-between px-3 py-2.5 sm:p-5"
      >
        {/* Top Shoulder Triggers: ZL (Left) · ZR (Right), cleanly offset below corner HUD & clear of Minimap */}
        <div
          className={`flex items-start justify-between ${
            hasMinimap ? 'pt-[108px] sm:pt-28' : 'pt-20 sm:pt-20'
          }`}
        >
          <div className="flex flex-col items-start gap-2">
            <button
              type="button"
              data-touch-button="true"
              aria-label="ZL Fijar objetivo"
              onPointerDown={(e) => {
                e.stopPropagation();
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

            {interactPrompt && (
              <button
                type="button"
                data-touch-button="true"
                aria-label={interactPrompt.label}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onAction('interact');
                }}
                className="pointer-events-auto rounded-lg px-3.5 py-1.5 font-display text-[11px] sm:text-xs font-bold tracking-wider bg-[#12382c]/95 border border-[#6effb2] text-[#eafff4] touch-none"
              >
                {getTouchInteractLabel(interactPrompt)}
              </button>
            )}
          </div>

          <div
            className={`flex flex-col items-end gap-2 ${
              hasMinimap ? 'mr-[98px] sm:mr-[128px]' : ''
            }`}
          >
            <button
              type="button"
              data-touch-button="true"
              aria-label="ZR Atacar con espada"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onAction('attackSword');
              }}
              className="pointer-events-auto rounded-lg px-3.5 py-1.5 font-display text-[11px] sm:text-xs font-bold tracking-wider bg-[#9f1c24]/92 border border-[#f5d37d] text-[#fff8e7] touch-none"
            >
              ZR · ESPADA
            </button>

            {elixirs > 0 && (
              <button
                type="button"
                data-touch-button="true"
                aria-label="Usar Elixir de bolsillo"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onAction('useElixir');
                }}
                className="pointer-events-auto rounded-lg px-3 py-1 font-display text-[11px] font-bold tracking-wider bg-[#123127]/92 border border-[#6effb2]/75 text-[#88ffc3] touch-none"
              >
                ELIXIR x{elixirs}
              </button>
            )}
          </div>
        </div>

        {/* Bottom Flanks: Resting Ghost Hints (non-blocking!) + PlayStation Face Diamond */}
        <div className="flex items-end justify-between pb-1">
          {/* Resting Ghost Left Joystick Hint (pointer-events-none so touching here spawns real floating stick!) */}
          <div
            className={`pointer-events-none flex flex-col items-center gap-1 transition-opacity duration-150 ${
              leftStick.active ? 'opacity-0' : 'opacity-65'
            }`}
          >
            <div
              className="relative rounded-full border border-dashed border-[#e7c572]/55 flex items-center justify-center"
              style={{
                width: leftSize,
                height: leftSize,
                backgroundColor: 'rgba(14, 18, 28, 0.34)',
              }}
            >
              <div
                className="rounded-full border border-[#f5dc96]/70"
                style={{
                  width: leftSize * 0.38,
                  height: leftSize * 0.38,
                  backgroundColor: 'rgba(231, 197, 114, 0.22)',
                }}
              />
            </div>
            <span className="text-[10px] tracking-wider text-[#e9dfc9]/80 hud-text-shadow">
              MOVER
            </span>
          </div>

          {/* Right Cluster: Resting Camera Ghost Hint + PlayStation Face Diamond (△, □, ○, ✕) */}
          <div className="flex items-end gap-2.5 sm:gap-5">
            <div
              className={`pointer-events-none flex flex-col items-center gap-1 transition-opacity duration-150 ${
                rightStick.active ? 'opacity-0' : 'opacity-60'
              }`}
            >
              <div
                className="relative rounded-full border border-dashed border-[#7ee8ff]/50 flex items-center justify-center"
                style={{
                  width: rightSize,
                  height: rightSize,
                  backgroundColor: 'rgba(14, 18, 28, 0.3)',
                }}
              >
                <div
                  className="rounded-full border border-[#7ee8ff]/70"
                  style={{
                    width: rightSize * 0.38,
                    height: rightSize * 0.38,
                    backgroundColor: 'rgba(108, 224, 255, 0.2)',
                  }}
                />
              </div>
              <span className="text-[10px] tracking-wider text-[#e9dfc9]/80 hud-text-shadow">
                CÁMARA
              </span>
            </div>

            {/* PlayStation-style 4-button diamond (each button stops propagation so it never spawns a joystick!) */}
            <div
              data-touch-button="true"
              className="pointer-events-none grid grid-cols-3 grid-rows-3 gap-1 items-center justify-items-center"
            >
              <div />
              {/* Triangle (Top): Special */}
              <button
                type="button"
                data-touch-button="true"
                aria-label="Triángulo ataque especial"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onAction('special');
                }}
                className={`${btnSize} pointer-events-auto rounded-full border border-[#5be6a8]/80 bg-[#121926]/85 text-[#6effbe] font-bold flex items-center justify-center touch-none active:scale-90`}
              >
                △
              </button>
              <div />

              {/* Square (Left): Staff Magic */}
              <button
                type="button"
                data-touch-button="true"
                aria-label="Cuadrado ataque báculo mágico"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onAction('attackStaff');
                }}
                className={`${btnSize} pointer-events-auto rounded-full border border-[#ff94d2]/80 bg-[#121926]/85 text-[#ffa6db] font-bold flex items-center justify-center touch-none active:scale-90`}
              >
                □
              </button>
              <div />
              {/* Circle (Right): Crouch / Back */}
              <button
                type="button"
                data-touch-button="true"
                aria-label="Círculo agacharse"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onAction('crouch');
                }}
                className={`${btnSize} pointer-events-auto rounded-full border font-bold flex items-center justify-center touch-none active:scale-90 ${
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
                data-touch-button="true"
                aria-label="Equis saltar"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onAction('jump');
                }}
                className={`${btnSize} pointer-events-auto rounded-full border border-[#6cc8ff]/85 bg-[#121926]/85 text-[#7cd2ff] font-bold flex items-center justify-center touch-none active:scale-90`}
              >
                ✕
              </button>
              <div />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
