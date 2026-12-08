import React, { useRef, useState } from 'react';
import {
  BatteryCharging,
  Flashlight,
  Footprints,
  Hand,
  HeartPulse,
  Maximize2,
  RotateCcw,
  Wind,
  Wine,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface MobileControlsProps {
  hud: HudSnapshot;
  onMove: (mx: number, my: number) => void;
  onSprint: (active: boolean) => void;
  onHoldBreath: (active: boolean) => void;
  onInteract: () => void;
  onToggleFlashlight: () => void;
  onToggleCrouch: () => void;
  onThrowBottle: () => void;
  onReloadBattery: () => void;
  onUseMedkit: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  hud,
  onMove,
  onSprint,
  onHoldBreath,
  onInteract,
  onToggleFlashlight,
  onToggleCrouch,
  onThrowBottle,
  onReloadBattery,
  onUseMedkit,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const joyTouchId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, sprinting: false });
  const [dismissPortrait, setDismissPortrait] = useState(false);

  const maxRadius = 42;

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = padRef.current;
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
    const nx = dx / maxRadius;
    const ny = -dy / maxRadius; // up on screen = +forward
    const autoSprint = ny > 0.84 && dist > maxRadius * 0.84;
    setKnob({ x: dx, y: dy, sprinting: autoSprint });
    onMove(nx, ny);
    onSprint(autoSprint);
  };

  const resetJoystick = () => {
    joyTouchId.current = null;
    setKnob({ x: 0, y: 0, sprinting: false });
    onMove(0, 0);
    onSprint(false);
  };

  const handleJoyStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (joyTouchId.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    joyTouchId.current = t.identifier;
    updateJoystick(t.clientX, t.clientY);
  };

  const handleJoyMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (joyTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId.current) {
        updateJoystick(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        resetJoystick();
        break;
      }
    }
  };

  const isNativeApk =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
        ?.isNativePlatform?.()
    );

  const requestFullscreen = (e: React.TouchEvent | React.MouseEvent) => {
    e.stopPropagation();
    const docEl = document.documentElement;
    if (!document.fullscreenElement && docEl.requestFullscreen) {
      docEl.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 hidden [@media(pointer:coarse)]:block select-none touch-none">
      {/* Subtle Portrait Orientation Reminder */}
      {!dismissPortrait && (
        <div className="pointer-events-auto fixed inset-0 z-50 hidden [@media(orientation:portrait)]:flex flex-col items-center justify-center bg-black/92 px-6 text-center">
          <RotateCcw className="h-10 w-10 text-amber-400 animate-pulse mb-3" />
          <div className="font-display text-xl tracking-[0.18em] text-zinc-100 uppercase">
            Putar HP ke Mode Landscape
          </div>
          <p className="mt-2 max-w-xs font-mono-doc text-xs text-zinc-400">
            The Quintilum dirancang untuk layar mendatar (landscape) agar kontrol senter & joystick nyaman.
          </p>
          <button
            onClick={() => setDismissPortrait(true)}
            className="mt-5 border border-zinc-700 bg-zinc-900/80 px-4 py-2 font-mono-doc text-[11px] tracking-[0.15em] text-zinc-300 uppercase"
          >
            Tetap Main
          </button>
        </div>
      )}

      {/* Fullscreen helper button (mobile web browser only; hidden in native Android APK which is already immersive) */}
      {!isNativeApk && (
        <button
          onTouchStart={requestFullscreen}
          onClick={requestFullscreen}
          aria-label="Layar Penuh"
          style={{
            top: 'max(3.25rem, calc(env(safe-area-inset-top) + 2.75rem))',
            right: 'max(0.85rem, env(safe-area-inset-right))',
          }}
          className="pointer-events-auto fixed flex h-8 w-8 items-center justify-center border border-zinc-700/70 bg-black/55 text-zinc-300 active:scale-95 active:bg-zinc-700/70"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Bottom-Left: Virtual Analog Joystick (hidden while inside locker) */}
      {!hud.isHiding && (
        <div
          ref={padRef}
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
          style={{
            bottom: 'max(1rem, env(safe-area-inset-bottom))',
            left: 'max(1.1rem, env(safe-area-inset-left))',
          }}
          className="pointer-events-auto fixed flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full border border-zinc-600/60 bg-black/45 backdrop-blur-[2px]"
        >
          <div className="pointer-events-none absolute top-1.5 font-mono-doc text-[7.5px] sm:text-[8px] tracking-widest text-zinc-500">
            LARI
          </div>
          <div
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
            className={`pointer-events-none flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border transition-colors ${
              knob.sprinting
                ? 'border-cyan-300 bg-cyan-500/40 shadow-[0_0_16px_rgba(34,211,238,0.5)]'
                : 'border-zinc-400/80 bg-zinc-200/20'
            }`}
          >
            <div className="h-3 w-3 rounded-full bg-zinc-200/70" />
          </div>
        </div>
      )}

      {/* Bottom-Right: Action Buttons Cluster */}
      <div
        style={{
          bottom: 'max(1rem, env(safe-area-inset-bottom))',
          right: 'max(1.1rem, env(safe-area-inset-right))',
        }}
        className="pointer-events-auto fixed flex flex-col items-end gap-2"
      >
        {/* Contextual Interact Button (large thumb target when looking at drawer/door/item) */}
        {hud.prompt && (
          <button
            onTouchStart={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className={`flex items-center gap-2 border px-3.5 py-2.5 font-mono-doc text-[11px] font-semibold tracking-[0.1em] active:scale-95 ${
              hud.prompt.locked
                ? 'border-red-500/80 bg-red-950/80 text-red-100 shadow-[0_0_16px_rgba(239,68,68,0.28)]'
                : 'border-amber-400/85 bg-amber-950/80 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.3)]'
            }`}
          >
            <Hand className={`h-4 w-4 shrink-0 ${hud.prompt.locked ? 'text-red-300' : 'text-amber-300'}`} />
            <div className="text-left leading-tight">
              <div>{hud.prompt.label}</div>
              {hud.prompt.sublabel && (
                <div className="text-[9px] font-normal opacity-80">{hud.prompt.sublabel}</div>
              )}
            </div>
          </button>
        )}

        {/* Locker Hold-Breath Button */}
        {hud.isHiding ? (
          <button
            onTouchStart={(e) => {
              e.stopPropagation();
              onHoldBreath(true);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              onHoldBreath(false);
            }}
            onTouchCancel={(e) => {
              e.stopPropagation();
              onHoldBreath(false);
            }}
            className={`flex items-center gap-2 border px-4 py-3 font-mono-doc text-xs tracking-[0.14em] uppercase ${
              hud.holdingBreath
                ? 'border-cyan-400 bg-cyan-950/85 text-cyan-100'
                : 'border-zinc-600 bg-black/65 text-zinc-200'
            }`}
          >
            <Wind className="h-4 w-4" />
            <span>TAHAN NAPAS</span>
          </button>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {/* Flashlight */}
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                onToggleFlashlight();
              }}
              className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border ${
                hud.flashlightOn
                  ? 'border-amber-400/80 bg-amber-950/65 text-amber-200'
                  : 'border-zinc-700 bg-black/55 text-zinc-400'
              }`}
            >
              <Flashlight className="h-4 w-4" />
              <span className="font-mono-doc text-[8px] mt-0.5">SENTER</span>
            </button>

            {/* Crouch */}
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                onToggleCrouch();
              }}
              className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border ${
                hud.isCrouching
                  ? 'border-emerald-400/80 bg-emerald-950/65 text-emerald-200'
                  : 'border-zinc-700 bg-black/55 text-zinc-300'
              }`}
            >
              <Footprints className="h-4 w-4" />
              <span className="font-mono-doc text-[8px] mt-0.5">JONGKOK</span>
            </button>

            {/* Throw Bottle */}
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                onThrowBottle();
              }}
              disabled={hud.bottles <= 0}
              className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border ${
                hud.bottles > 0
                  ? 'border-zinc-600 bg-black/60 text-zinc-200 active:bg-zinc-700/70'
                  : 'border-zinc-800 bg-black/35 text-zinc-600'
              }`}
            >
              <Wine className="h-4 w-4" />
              <span className="font-mono-doc text-[8px] mt-0.5">×{hud.bottles}</span>
            </button>

            {/* Reload Battery */}
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                onReloadBattery();
              }}
              disabled={hud.spareBatteries <= 0}
              className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border ${
                hud.spareBatteries > 0
                  ? hud.battery < 35
                    ? 'border-amber-400 bg-amber-950/75 text-amber-200 animate-pulse'
                    : 'border-zinc-600 bg-black/60 text-zinc-200'
                  : 'border-zinc-800 bg-black/35 text-zinc-600'
              }`}
            >
              <BatteryCharging className="h-4 w-4" />
              <span className="font-mono-doc text-[8px] mt-0.5">×{hud.spareBatteries}</span>
            </button>

            {/* Medkit */}
            {hud.medkits > 0 && (
              <button
                onTouchStart={(e) => {
                  e.stopPropagation();
                  onUseMedkit();
                }}
                className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-red-500/80 bg-red-950/70 text-red-200 active:scale-95"
              >
                <HeartPulse className="h-4 w-4" />
                <span className="font-mono-doc text-[8px] mt-0.5">P3K</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
