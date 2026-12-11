import React from 'react';
import {
  BatteryCharging,
  Cross,
  EyeOff,
  Flashlight,
  FlashlightOff,
  HeartPulse,
  KeyRound,
  Map as MapIcon,
  Pause,
  Volume2,
  VolumeX,
  Wind,
  Wine,
  Zap,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface Props {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onPause: () => void;
  onToggleBlueprint: () => void;
  onRequestLock: () => void;
  onInteract: () => void;
  onToggleFlashlight: () => void;
  onReloadBattery: () => void;
  onThrowBottle: () => void;
  onUseMedkit: () => void;
}

export const GameHUD: React.FC<Props> = ({
  hud,
  onToggleMute,
  onPause,
  onToggleBlueprint,
  onRequestLock,
  onInteract,
  onToggleFlashlight,
  onReloadBattery,
  onThrowBottle,
  onUseMedkit,
}) => {
  // Yaw 0 = North (Utara), -PI/2 = East (Timur), PI = South (Selatan), +PI/2 = West (Barat)
  const headingDeg = (((-hud.playerYaw * 180) / Math.PI) % 360 + 360) % 360;
  const compassDirs = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  const compassLabel = compassDirs[Math.round(headingDeg / 45) % 8];

  const isInjured = hud.health === 1 && hud.maxHealth > 1;
  const isChase = hud.entityState === 'chase';
  const bloodOpacity = Math.min(
    0.85,
    hud.damageFlash * 0.75 + (isInjured ? 0.28 + hud.heartbeatRate * 0.16 : 0)
  );
  const dangerRimOpacity = isChase
    ? 0.36
    : Math.max(0, (hud.detectionMeter - 0.15) * 0.42);
  const breathDim =
    hud.isHiding && hud.breath < 45 ? ((45 - hud.breath) / 45) * 0.58 : 0;

  const toastColor =
    hud.toastTone === 'danger'
      ? 'border-red-500/70 bg-red-950/75 text-red-100'
      : hud.toastTone === 'warn'
      ? 'border-amber-500/60 bg-amber-950/70 text-amber-100'
      : hud.toastTone === 'success'
      ? 'border-emerald-500/60 bg-emerald-950/70 text-emerald-100'
      : 'border-zinc-500/40 bg-black/70 text-zinc-200';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* 1. LOCKER VIGNETTE (player peeks out directly through real 3D metal louver slats!) */}
      {hud.isHiding && (
        <div
          className="fixed inset-0 transition-opacity duration-200"
          style={{
            background:
              'radial-gradient(circle at center, rgba(0,0,0,0) 38%, rgba(4,6,7,0.72) 80%, rgba(0,0,0,0.95) 100%)',
          }}
        />
      )}

      {/* 2. ATMOSPHERIC BASE VIGNETTE (tighter when crouching or breath fading) */}
      <div
        className="fixed inset-0 transition-opacity duration-300"
        style={{
          background: hud.isCrouching
            ? 'radial-gradient(ellipse at center, transparent 42%, rgba(2,4,6,0.82) 100%)'
            : 'radial-gradient(ellipse at center, transparent 52%, rgba(2,4,6,0.68) 100%)',
        }}
      />

      {/* 3. LOW BREATH TUNNEL VISION */}
      {breathDim > 0.02 && (
        <div
          className="fixed inset-0"
          style={{
            opacity: breathDim,
            background:
              'radial-gradient(circle at center, transparent 22%, rgba(0,0,0,0.98) 80%)',
          }}
        />
      )}

      {/* 4. INJURY / DAMAGE BLOOD VIGNETTE */}
      {bloodOpacity > 0.01 && (
        <div
          className="fixed inset-0 transition-opacity duration-150"
          style={{
            opacity: bloodOpacity,
            background:
              'radial-gradient(ellipse at center, transparent 38%, rgba(120,10,10,0.88) 100%)',
          }}
        />
      )}

      {/* 4B. TOXIC GAS VIGNETTE */}
      {hud.inToxicGas && (
        <div
          className="fixed inset-0 transition-opacity duration-200"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(110,231,72,0.08) 32%, rgba(45,95,22,0.72) 100%)',
          }}
        />
      )}

      {/* 4C. HEAVY CARRY INDICATOR (Battery L3 or Rotor L2) */}
      {(hud.carryingHeavyBattery || hud.carryingHeavyRotor) && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 border border-amber-400/70 bg-amber-950/85 px-3.5 py-1.5 font-mono-doc text-[11px] tracking-[0.14em] text-amber-100 shadow-[0_0_24px_rgba(245,158,11,0.35)]">
          <Zap className="h-3.5 w-3.5 text-amber-300" />
          <span>
            {hud.carryingHeavyBattery
              ? hud.floorId === 'floor1'
                ? 'MEMBAWA BATERAI INDUSTRI TIMBAL • PASANG DI RUANG GENERATOR'
                : 'MEMBAWA BATERAI INDUSTRI TIMBAL (BERAT) • KIRIM VIA LIFT BARANG TIMUR'
              : hud.floorId === 'floor1'
              ? 'MEMBAWA KOMPONEN ROTOR GENERATOR • PASANG DI RUANG GENERATOR'
              : 'MEMBAWA KOMPONEN ROTOR GENERATOR (BERAT) • KIRIM VIA LIFT BARANG TIMUR'}
          </span>
        </div>
      )}

      {/* 4D. METROIDVANIA STATUS BAR (Stun Gun, Safe Code, Lift Cargo, Generator, Keycards) */}
      {(hud.hasStunGun ||
        hud.hasArchiveKeycard ||
        hud.hasExitKeycard ||
        hud.safeCodesFoundCount > 0 ||
        hud.entityStunRemaining > 4 ||
        hud.dumbwaiterCargo !== 'empty' ||
        hud.floorId === 'floor1' ||
        hud.generatorPowered) && (
        <div className="fixed top-28 right-4 z-20 flex flex-col items-end gap-1.5 font-mono-doc text-[10px] tracking-[0.12em]">
          {hud.entityStunRemaining > 4 && (
            <div className="border border-cyan-400/70 bg-cyan-950/85 px-2.5 py-1 text-cyan-100 shadow-[0_0_16px_rgba(56,189,248,0.35)]">
              ENTITAS 09 LUMPUH: {hud.entityStunRemaining} DTK
            </div>
          )}
          {hud.dumbwaiterCargo !== 'empty' && (
            <div className="border border-purple-400/70 bg-purple-950/85 px-2.5 py-1 text-purple-100">
              LIFT BARANG TERISI (1/1):{' '}
              {hud.dumbwaiterCargo === 'battery' ? 'BATERAI L3' : 'ROTOR L2'} • AMBIL DI BASEMENT
            </div>
          )}
          {(hud.floorId === 'floor1' ||
            hud.batteryInstalledInGen ||
            hud.rotorInstalledInGen ||
            hud.generatorPowered) && (
            <div
              className={`border px-2.5 py-1 ${
                hud.generatorPowered
                  ? 'border-emerald-400/75 bg-emerald-950/85 text-emerald-100'
                  : 'border-amber-500/60 bg-black/75 text-amber-200'
              }`}
            >
              {hud.generatorPowered
                ? 'GENERATOR UTAMA: AKTIF ✓'
                : `GENERATOR UTAMA: ${(hud.batteryInstalledInGen ? 1 : 0) + (hud.rotorInstalledInGen ? 1 : 0)}/2 (BATERAI ${hud.batteryInstalledInGen ? '✓' : '✗'} • ROTOR ${hud.rotorInstalledInGen ? '✓' : '✗'})`}
            </div>
          )}
          {hud.hasStunGun && (
            <div className="border border-sky-500/60 bg-slate-950/80 px-2.5 py-1 text-sky-200">
              PISTOL BIUS: {hud.stunAmmo} PELURU • HIT {hud.entityStunHits}/2 • [KLIK KIRI / V]
            </div>
          )}
          {!hud.archiveSafeOpened && (hud.floorId === 'floor2' || hud.safeCodesFoundCount > 0) && (
            <div className="border border-amber-500/50 bg-black/75 px-2.5 py-1 text-amber-200">
              KODE BRANKAS ({hud.safeCodesFoundCount}/4): [{hud.safeCodeDisplay}]
            </div>
          )}
          {hud.hasArchiveKeycard && (
            <div className="border border-orange-500/50 bg-orange-950/70 px-2.5 py-1 text-orange-200">
              KARTU RUANG ARSIP L2 ✓
            </div>
          )}
          {hud.hasExitKeycard && (
            <div className="border border-emerald-400/70 bg-emerald-950/80 px-2.5 py-1 text-emerald-100">
              KARTU AKSES EXIT ✓
            </div>
          )}
        </div>
      )}

      {/* 5. DETECTION / CHASE RIM PULSE */}
      {dangerRimOpacity > 0.02 && (
        <div
          className={`fixed inset-0 ${isChase ? 'animate-subtle-pulse' : ''}`}
          style={{
            opacity: dangerRimOpacity,
            boxShadow: 'inset 0 0 95px rgba(220, 32, 24, 0.72)',
          }}
        />
      )}

      {/* 6. ELECTROMAGNETIC PROXIMITY STATIC + SUBTLE FILM GRAIN */}
      <div
        className="film-grain-overlay animate-grain fixed -inset-6"
        style={{ opacity: 0.055 + hud.staticIntensity * 0.28 }}
      />
      {hud.staticIntensity > 0.14 && (
        <div
          className="scanlines fixed inset-0"
          style={{ opacity: hud.staticIntensity * 0.45 }}
        />
      )}

      {/* ==================== TOP BAR ==================== */}
      <div className="fixed inset-x-0 top-0 flex items-start justify-between gap-2 safe-pad-top sm:p-5">
        {/* Top-Left: Objective + Room Name */}
        <div className="space-y-1 min-w-0 max-w-[44vw] sm:max-w-none">
          <div className="inline-flex items-center gap-2 border-l-2 border-emerald-400/80 bg-black/55 px-2.5 py-1 sm:px-3 sm:py-1.5 backdrop-blur-xs">
            <Zap
              className={`h-3.5 w-3.5 shrink-0 ${
                hud.exitOpen
                  ? 'text-emerald-400'
                  : hud.powerActivated
                  ? 'text-red-400 animate-pulse'
                  : 'text-amber-400'
              }`}
            />
            <div className="min-w-0">
              <div className="font-display text-xs sm:text-[15px] tracking-[0.1em] sm:tracking-[0.12em] text-zinc-100 leading-tight truncate">
                {hud.objectiveText}
              </div>
              <div className="font-mono-doc text-[9px] sm:text-[10px] text-zinc-400 leading-tight mt-0.5 truncate">
                {hud.objectiveSubtext}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pl-1 font-mono-doc text-[9px] sm:text-[10px] tracking-[0.14em] sm:tracking-[0.18em] text-zinc-400/90 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/70" />
            <span className="border border-zinc-700/80 bg-black/50 px-1 text-[8.5px] sm:text-[9px] text-zinc-200">
              {compassLabel}
            </span>
            <span className="truncate max-w-[30vw] sm:max-w-none">{hud.currentRoomName}</span>
            {hud.isCrouching && (
              <span className="border border-sky-400/40 bg-sky-950/60 px-1 py-0.2 text-[8.5px] text-sky-200">
                JONGKOK
              </span>
            )}
            {hud.isHiding && (
              <span className="inline-flex items-center gap-1 border border-emerald-400/40 bg-emerald-950/70 px-1 py-0.2 text-[8.5px] text-emerald-200">
                <EyeOff className="h-2.5 w-2.5" /> SEMBUNYI
              </span>
            )}
          </div>

          {hud.floorPuzzles && hud.floorPuzzles.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pl-1 pt-0.5">
              {hud.floorPuzzles.map((pz) => (
                <span
                  key={pz.id}
                  className={`font-mono-doc border px-1.5 py-0.5 text-[9px] tracking-wider ${
                    pz.status === 'solved'
                      ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                      : 'border-amber-500/35 bg-black/55 text-amber-200/90'
                  }`}
                >
                  {pz.status === 'solved' ? '✓' : '◆'} {pz.label}: {pz.progressText}
                </span>
              ))}
            </div>
          )}

          {hud.isDowned && (
            <div className="mt-1 border border-red-500/60 bg-red-950/80 px-3 py-1.5 font-mono-doc text-[11px] text-red-100">
              <div className="font-bold tracking-widest">GUGUR — MODE SPECTATE</div>
              <div className="text-[10px] text-red-200/90">
                {hud.spectateTargetName
                  ? `Menyaksikan ${hud.spectateTargetName} • Sisa Revive Tim: ${hud.revivesRemaining}`
                  : `Menunggu rekan melakukan revive... (Sisa Revive: ${hud.revivesRemaining})`}
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: Compact Android / Mobile Telemetry Bar (prevents overlap with bottom joystick & buttons!) */}
        <div className="hidden [@media(pointer:coarse)]:flex items-center gap-1.5 border border-zinc-700/60 bg-black/60 px-2 py-1 backdrop-blur-xs shrink-0">
          {/* HP */}
          <div className={`flex items-center gap-1 font-mono-doc text-[10px] ${isInjured ? 'text-red-300' : 'text-emerald-300'}`}>
            <HeartPulse className={`h-3.5 w-3.5 ${isInjured || hud.heartbeatRate > 0.55 ? 'animate-pulse text-red-400' : ''}`} />
            <span>{hud.health}/{hud.maxHealth}</span>
          </div>

          <span className="h-3 w-[1px] bg-zinc-700/80" />

          {/* Battery % */}
          <div className="flex items-center gap-1 font-mono-doc text-[10px] text-amber-200">
            {hud.flashlightOn ? (
              <Flashlight className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <FlashlightOff className="h-3.5 w-3.5 text-zinc-500" />
            )}
            <span className={hud.battery < 20 ? 'text-red-400 animate-pulse' : 'text-zinc-200'}>
              {Math.round(hud.battery)}%
            </span>
          </div>

          <span className="h-3 w-[1px] bg-zinc-700/80" />

          {/* 4 Fuse slots */}
          <div className="flex items-center gap-0.5">
            {Array.from({ length: hud.fusesTotal }).map((_, i) => {
              const installed = i < hud.fusesInstalled;
              const carried = !installed && i < hud.fusesInstalled + hud.fusesCarried;
              return (
                <span
                  key={i}
                  className={`h-2.5 w-1.5 rounded-[1px] ${
                    installed
                      ? 'bg-emerald-400'
                      : carried
                      ? 'bg-cyan-300 animate-pulse'
                      : 'bg-zinc-800 border border-zinc-700'
                  }`}
                />
              );
            })}
          </div>

          {hud.hasDoctorKey && (
            <>
              <span className="h-3 w-[1px] bg-zinc-700/80" />
              <KeyRound className="h-3.5 w-3.5 text-amber-300" />
            </>
          )}

          <span className="h-3 w-[1px] bg-zinc-700/80" />

          {/* Compact EMF 5-LED */}
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((lv) => {
              const lit = hud.emfLevel >= lv;
              const col =
                lv <= 2
                  ? 'bg-emerald-400'
                  : lv === 3
                  ? 'bg-yellow-400'
                  : lv === 4
                  ? 'bg-orange-500'
                  : 'bg-red-500 animate-ping';
              return (
                <span
                  key={lv}
                  className={`h-2 w-2 rounded-full ${lit ? col : 'bg-zinc-800'}`}
                />
              );
            })}
          </div>
        </div>

        {/* Top-Right: Compact Action Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            onClick={onToggleBlueprint}
            title="Denah Evakuasi [TAB]"
            className="flex items-center gap-1.5 border border-zinc-700/70 bg-black/55 px-2.5 py-2 sm:py-1.5 font-mono-doc text-[11px] text-zinc-300 hover:border-zinc-400 hover:text-white active:scale-95 transition cursor-pointer"
          >
            <MapIcon className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-emerald-400/80" />
            <span className="hidden sm:inline [@media(pointer:coarse)]:hidden">DENAH</span>
            <span className="hidden [@media(pointer:fine)]:inline text-[9px] text-zinc-500">[TAB]</span>
          </button>
          <button
            onClick={onToggleMute}
            title={hud.muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
            className="border border-zinc-700/70 bg-black/55 p-2 sm:p-1.5 text-zinc-300 hover:border-zinc-400 hover:text-white active:scale-95 transition cursor-pointer"
          >
            {hud.muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            onClick={onPause}
            title="Jeda [ESC]"
            className="border border-zinc-700/70 bg-black/55 p-2 sm:p-1.5 text-zinc-300 hover:border-zinc-400 hover:text-white active:scale-95 transition cursor-pointer"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* RED ALERT EXIT UNLOCK PROGRESS BANNER */}
      {hud.powerActivated && !hud.exitOpen && (
        <div className="fixed left-1/2 top-16 -translate-x-1/2 w-[min(320px,84vw)] border border-red-500/70 bg-red-950/70 px-3.5 py-2 backdrop-blur-xs">
          <div className="flex items-center justify-between font-mono-doc text-[10px] tracking-[0.2em] text-red-200">
            <span className="animate-pulse">MEMBUKA GERBANG KELUAR</span>
            <span>{Math.round(hud.exitUnlockProgress * 100)}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-black/60">
            <div
              className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 transition-all duration-100"
              style={{ width: `${hud.exitUnlockProgress * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* ==================== CENTER CROSSHAIR & PROMPT ==================== */}
      {!hud.showBlueprint && (
        <>
          {/* Reticle dot — strictly locked at exact screen center (50%, 50%) so prompts never shift it! */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
            <div
              className={`rounded-full transition-all duration-150 ${
                hud.prompt
                  ? hud.prompt.locked
                    ? 'h-3 w-3 border-2 border-red-400 bg-red-500/30'
                    : 'h-3 w-3 border-2 border-emerald-300 bg-white/80 scale-110'
                  : 'h-1.5 w-1.5 bg-white/60 shadow-[0_0_6px_rgba(0,0,0,0.9)]'
              }`}
            />
          </div>

          {/* Suspicion arc indicator & contextual interact prompt anchored independently BELOW center */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 translate-y-4 flex flex-col items-center pointer-events-none">
            {hud.detectionMeter > 0.12 && !hud.isHiding && (
              <div className="mb-2.5 h-1 w-14 overflow-hidden rounded-full bg-black/60">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${hud.detectionMeter * 100}%`,
                    backgroundColor: hud.detectionMeter > 0.7 ? '#ef4444' : '#f59e0b',
                  }}
                />
              </div>
            )}

            {hud.prompt && (
              <button
                onClick={onInteract}
                className={`pointer-events-auto flex items-center gap-2.5 border px-3 py-1.5 backdrop-blur-xs shadow-lg cursor-pointer ${
                  hud.prompt.locked
                    ? 'border-red-500/50 bg-black/75 text-red-200'
                    : 'border-zinc-400/50 bg-black/75 text-zinc-100'
                }`}
              >
                <span
                  className={`font-mono-doc flex h-5 min-w-[20px] items-center justify-center px-1 text-[11px] font-bold ${
                    hud.prompt.locked
                      ? 'bg-red-900/80 text-red-100'
                      : 'bg-zinc-100 text-zinc-950'
                  }`}
                >
                  {hud.prompt.key}
                </span>
                <div className="text-left leading-tight">
                  <div className="text-xs font-medium tracking-wide">{hud.prompt.label}</div>
                  {hud.prompt.sublabel && (
                    <div className="font-mono-doc text-[9.5px] text-zinc-400">
                      {hud.prompt.sublabel}
                    </div>
                  )}
                </div>
              </button>
            )}
          </div>
        </>
      )}

      {/* ==================== EVENT WHISPER TOAST ==================== */}
      {hud.toastText && (
        <div className="fixed bottom-24 [@media(pointer:coarse)]:bottom-14 left-1/2 -translate-x-1/2 max-w-[56vw] sm:max-w-[90vw]">
          <div
            className={`border px-3 sm:px-4 py-1 sm:py-1.5 text-center font-mono-doc text-[10.5px] sm:text-[11.5px] tracking-wide shadow-xl backdrop-blur-xs ${toastColor}`}
          >
            {hud.toastText}
          </div>
        </div>
      )}

      {/* ==================== BREATH / STAMINA CENTER METER ==================== */}
      <div className="fixed bottom-14 [@media(pointer:coarse)]:bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
        {hud.isHiding ? (
          <div className="w-44 sm:w-52 border border-zinc-700/70 bg-black/75 px-3 py-1.5 sm:py-2">
            <div className="flex items-center justify-between font-mono-doc text-[10px]">
              <span className="flex items-center gap-1.5 text-zinc-200">
                <Wind className="h-3 w-3 text-sky-300" />
                {hud.breathExhausted
                  ? 'TERENGAH!'
                  : hud.holdingBreath
                  ? 'MENAHAN NAPAS'
                  : 'TAHAN NAPAS'}
              </span>
              <span className={hud.breath < 30 ? 'text-red-400' : 'text-zinc-400'}>
                {Math.round(hud.breath)}%
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden bg-zinc-900">
              <div
                className={`h-full transition-all duration-75 ${
                  hud.breathExhausted
                    ? 'bg-red-500 animate-pulse'
                    : hud.breath < 30
                    ? 'bg-amber-400'
                    : 'bg-sky-400'
                }`}
                style={{ width: `${hud.breath}%` }}
              />
            </div>
          </div>
        ) : (
          hud.stamina < 98 && (
            <div className="w-32 sm:w-40">
              <div className="h-1 w-full overflow-hidden bg-black/65">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.stamina < 25 ? 'bg-red-400' : 'bg-zinc-200/85'
                  }`}
                  style={{ width: `${hud.stamina}%` }}
                />
              </div>
            </div>
          )
        )}

        {/* Unobtrusive fallback mouse-look prompt only on Desktop when Pointer Lock isn't engaged */}
        {!hud.pointerLocked && !hud.showBlueprint && (
          <button
            onClick={onRequestLock}
            className="pointer-events-auto [@media(pointer:coarse)]:hidden font-mono-doc border border-zinc-600/50 bg-black/60 px-2.5 py-0.5 text-[10px] text-zinc-300 hover:border-zinc-300 hover:text-white transition cursor-pointer"
          >
            Klik layar untuk kunci kamera • atau seret mouse / tombol ← →
          </button>
        )}
      </div>

      {/* ==================== BOTTOM STATUS STRIP (Desktop only; Android uses Top-Center telemetry) ==================== */}
      <div className="fixed inset-x-0 bottom-0 flex [@media(pointer:coarse)]:hidden items-end justify-between p-4 sm:p-5 gap-3">
        {/* Bottom-Left: Survival Telemetry */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Health pulse */}
          <div
            className={`flex items-center gap-1.5 border px-2.5 py-1.5 bg-black/55 backdrop-blur-xs ${
              isInjured
                ? 'border-red-500/70 text-red-300'
                : 'border-zinc-700/60 text-emerald-300/90'
            }`}
          >
            <HeartPulse
              className={`h-4 w-4 ${
                isInjured || hud.heartbeatRate > 0.55 ? 'animate-pulse text-red-400' : ''
              }`}
            />
            <span className="font-mono-doc text-[10.5px] font-medium">
              {hud.health}/{hud.maxHealth}
            </span>
          </div>

          {/* Flashlight + Battery */}
          <div className="flex items-center gap-2 border border-zinc-700/60 bg-black/55 px-2.5 py-1.5 backdrop-blur-xs">
            <button
              onClick={onToggleFlashlight}
              title="Senter [F]"
              className="flex items-center gap-1 text-zinc-200 hover:text-amber-200 cursor-pointer"
            >
              {hud.flashlightOn ? (
                <Flashlight className="h-4 w-4 text-amber-300" />
              ) : (
                <FlashlightOff className="h-4 w-4 text-zinc-500" />
              )}
            </button>
            <div className="w-16 sm:w-20">
              <div className="h-1.5 w-full overflow-hidden bg-zinc-900">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.battery < 20
                      ? 'bg-red-500 animate-pulse'
                      : hud.battery < 45
                      ? 'bg-amber-400'
                      : 'bg-amber-200'
                  }`}
                  style={{ width: `${hud.battery}%` }}
                />
              </div>
              <div className="mt-0.5 flex justify-between font-mono-doc text-[9px] text-zinc-400">
                <span>[F]</span>
                <span>{Math.round(hud.battery)}%</span>
              </div>
            </div>
            <button
              onClick={onReloadBattery}
              title="Ganti Baterai [R]"
              className="ml-0.5 flex items-center gap-0.5 border-l border-zinc-700/70 pl-2 font-mono-doc text-[10px] text-amber-300/90 hover:text-white cursor-pointer"
            >
              <BatteryCharging className="h-3.5 w-3.5" />
              <span>×{hud.spareBatteries}</span>
            </button>
          </div>

          {/* 4 Fuse Status Slots */}
          <div
            title="Sekering (Hijau = Terpasang, Cyan = Dibawa)"
            className="flex items-center gap-1 border border-zinc-700/60 bg-black/55 px-2.5 py-2 backdrop-blur-xs"
          >
            <Zap className="mr-0.5 h-3.5 w-3.5 text-zinc-400" />
            {Array.from({ length: hud.fusesTotal }).map((_, i) => {
              const installed = i < hud.fusesInstalled;
              const carried = !installed && i < hud.fusesInstalled + hud.fusesCarried;
              return (
                <span
                  key={i}
                  className={`h-3 w-2 rounded-[1px] transition-all ${
                    installed
                      ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]'
                      : carried
                      ? 'bg-cyan-300 animate-pulse'
                      : 'bg-zinc-800 border border-zinc-700'
                  }`}
                />
              );
            })}
          </div>

          {/* Glass Bottles [G] */}
          <button
            onClick={onThrowBottle}
            title="Lempar Botol Pengalih [G / Klik Kanan]"
            className={`flex items-center gap-1 border px-2.5 py-1.5 font-mono-doc text-[10.5px] bg-black/55 backdrop-blur-xs transition cursor-pointer ${
              hud.bottles > 0
                ? 'border-zinc-700/60 text-emerald-200 hover:border-emerald-400/70'
                : 'border-zinc-800/60 text-zinc-600'
            }`}
          >
            <Wine className="h-3.5 w-3.5" />
            <span>×{hud.bottles}</span>
            <span className="text-[9px] text-zinc-500">[G]</span>
          </button>

          {/* Doctor Key Badge (visible once found) */}
          {hud.hasDoctorKey && (
            <div
              title="Kartu Akses Lab L3"
              className="flex items-center gap-1 border border-amber-400/60 bg-amber-950/60 px-2.5 py-1.5 font-mono-doc text-[10px] text-amber-200"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">KUNCI</span>
            </div>
          )}

          {/* Medkit [H] (visible when carrying) */}
          {hud.medkits > 0 && (
            <button
              onClick={onUseMedkit}
              title="Gunakan P3K [H]"
              className="flex items-center gap-1 border border-red-400/60 bg-red-950/55 px-2.5 py-1.5 font-mono-doc text-[10px] text-red-100 hover:border-red-300 cursor-pointer"
            >
              <Cross className="h-3.5 w-3.5 text-red-400" />
              <span>×{hud.medkits} [H]</span>
            </button>
          )}
        </div>

        {/* Bottom-Right: Diegetic EMF Proximity Meter + Sound Emission Bars */}
        <div className="flex items-center gap-2.5">
          {/* Noise Level Indicator */}
          <div
            title="Kebisingan Langkahmu"
            className="hidden sm:flex items-end gap-[2px] border border-zinc-700/60 bg-black/55 px-2.5 py-1.5 h-[34px]"
          >
            <span className="mr-1.5 self-center font-mono-doc text-[9px] tracking-widest text-zinc-500">
              SUARA
            </span>
            {[0.18, 0.36, 0.56, 0.78].map((th, idx) => {
              const active = hud.noiseLevel >= th;
              return (
                <span
                  key={idx}
                  className={`w-1 transition-all duration-100 ${
                    active
                      ? idx === 3
                        ? 'bg-red-400'
                        : idx === 2
                        ? 'bg-amber-300'
                        : 'bg-zinc-200'
                      : 'bg-zinc-800'
                  }`}
                  style={{ height: `${6 + idx * 4}px` }}
                />
              );
            })}
          </div>

          {/* EMF 5-LED Proximity Sensor */}
          <div
            title="Sensor EMF (Jarak Entitas)"
            className={`flex items-center gap-1 border bg-black/60 px-2.5 py-1.5 h-[34px] backdrop-blur-xs ${
              hud.emfLevel >= 4 ? 'border-red-500/70' : 'border-zinc-700/60'
            }`}
          >
            <span className="mr-1 font-mono-doc text-[9px] tracking-widest text-zinc-400">
              EMF
            </span>
            {[1, 2, 3, 4, 5].map((lv) => {
              const lit = hud.emfLevel >= lv;
              const col =
                lv <= 2
                  ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                  : lv === 3
                  ? 'bg-yellow-400 shadow-[0_0_6px_#facc15]'
                  : lv === 4
                  ? 'bg-orange-500 shadow-[0_0_7px_#f97316]'
                  : 'bg-red-500 shadow-[0_0_10px_#ef4444] animate-ping';
              return (
                <span
                  key={lv}
                  className={`h-2.5 w-2.5 rounded-full transition-all ${
                    lit ? col : 'bg-zinc-800'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
