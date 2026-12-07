import React, { useEffect, useRef, useState } from 'react';
import { BlueprintMap } from './components/BlueprintMap';
import { GameHUD } from './components/GameHUD';
import { NoteModal } from './components/NoteModal';
import {
  EndOverlay,
  JumpscareOverlay,
  PauseOverlay,
  TitleOverlay,
} from './components/Overlays';
import { HorrorGameEngine } from './game/engine';
import { Difficulty, FloorId, GraphicsQuality, HudSnapshot } from './game/types';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HorrorGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    try {
      const engine = new HorrorGameEngine(el, (snap) => {
        setHud(snap);
      });
      engineRef.current = engine;
      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch (err) {
      setWebglError(
        err instanceof Error
          ? err.message
          : 'WebGL tidak didukung pada peramban ini.'
      );
      return undefined;
    }
  }, []);

  const handleSelectDifficulty = (d: Difficulty) => {
    engineRef.current?.setDifficulty(d);
  };

  const handleSelectGraphics = (q: GraphicsQuality) => {
    engineRef.current?.setGraphicsQuality(q);
  };

  const handleSelectFloor = (f: FloorId) => {
    engineRef.current?.setStartFloor(f);
  };

  const handleStart = () => {
    engineRef.current?.startNewGame();
  };

  const handleTouchDir = (mx: number, my: number) => (e: React.TouchEvent | React.MouseEvent) => {
    e.stopPropagation();
    engineRef.current?.setTouchMove(mx, my);
  };

  const stopTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    e.stopPropagation();
    engineRef.current?.setTouchMove(0, 0);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#040608]">
      {/* Full-viewport live 3D WebGL Canvas */}
      <div ref={containerRef} className="fixed inset-0 h-full w-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black p-6 text-center">
          <div className="max-w-md border border-red-800/60 bg-zinc-950 p-6">
            <h1 className="font-display text-2xl tracking-widest text-red-400">
              WEBGL TIDAK TERSEDIA
            </h1>
            <p className="mt-2 font-mono-doc text-xs text-zinc-400">
              {webglError}
            </p>
          </div>
        </div>
      )}

      {hud && hud.phase === 'title' && (
        <TitleOverlay
          difficulty={hud.difficulty}
          graphicsQuality={hud.graphicsQuality}
          floorId={hud.floorId}
          devDisableEnemy={hud.devDisableEnemy}
          devFullbright={hud.devFullbright}
          devUnlimitedStamina={hud.devUnlimitedStamina}
          muted={hud.muted}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectGraphics={handleSelectGraphics}
          onSelectFloor={handleSelectFloor}
          onToggleDevEnemy={() => engineRef.current?.toggleDevDisableEnemy()}
          onToggleDevFullbright={() => engineRef.current?.toggleDevFullbright()}
          onToggleDevUnlimitedStamina={() => engineRef.current?.toggleDevUnlimitedStamina()}
          onStart={handleStart}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {hud && hud.phase === 'playing' && (
        <>
          <GameHUD
            hud={hud}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onPause={() => engineRef.current?.pauseGame()}
            onToggleBlueprint={() => engineRef.current?.toggleBlueprint()}
            onRequestLock={() => engineRef.current?.requestPointerLock()}
            onInteract={() => engineRef.current?.triggerInteract()}
            onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
            onReloadBattery={() => engineRef.current?.reloadBattery()}
            onThrowBottle={() => engineRef.current?.throwBottle()}
            onUseMedkit={() => engineRef.current?.useMedkit()}
          />

          {/* Subtle D-pad shown ONLY on coarse touchscreens (phones/tablets) */}
          {!hud.isHiding && !hud.showBlueprint && (
            <div className="hidden [@media(pointer:coarse)]:grid fixed bottom-20 left-5 z-20 grid-cols-3 gap-1.5 opacity-75">
              <div />
              <button
                onTouchStart={handleTouchDir(0, 1)}
                onTouchEnd={stopTouchMove}
                className="h-11 w-11 border border-zinc-500/60 bg-black/60 font-mono-doc text-sm text-zinc-200 active:bg-zinc-700"
              >
                ▲
              </button>
              <div />
              <button
                onTouchStart={handleTouchDir(-1, 0)}
                onTouchEnd={stopTouchMove}
                className="h-11 w-11 border border-zinc-500/60 bg-black/60 font-mono-doc text-sm text-zinc-200 active:bg-zinc-700"
              >
                ◀
              </button>
              <button
                onTouchStart={handleTouchDir(0, -1)}
                onTouchEnd={stopTouchMove}
                className="h-11 w-11 border border-zinc-500/60 bg-black/60 font-mono-doc text-sm text-zinc-200 active:bg-zinc-700"
              >
                ▼
              </button>
              <button
                onTouchStart={handleTouchDir(1, 0)}
                onTouchEnd={stopTouchMove}
                className="h-11 w-11 border border-zinc-500/60 bg-black/60 font-mono-doc text-sm text-zinc-200 active:bg-zinc-700"
              >
                ▶
              </button>
            </div>
          )}

          {hud.showBlueprint && (
            <BlueprintMap
              hud={hud}
              onClose={() => engineRef.current?.toggleBlueprint()}
            />
          )}
        </>
      )}

      {hud && hud.phase === 'paused' && (
        <PauseOverlay
          hud={hud}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={handleStart}
          onTitle={() => engineRef.current?.returnToTitle()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onSelectGraphics={handleSelectGraphics}
          onToggleDevEnemy={() => engineRef.current?.toggleDevDisableEnemy()}
          onToggleDevFullbright={() => engineRef.current?.toggleDevFullbright()}
          onToggleDevUnlimitedStamina={() => engineRef.current?.toggleDevUnlimitedStamina()}
          onDevUnlockAll={() => engineRef.current?.devUnlockAll()}
        />
      )}

      {hud && hud.phase === 'note' && hud.activeNote && (
        <NoteModal
          note={hud.activeNote}
          notesFound={hud.notesFoundCount}
          totalNotes={hud.totalNotesCount}
          onClose={() => engineRef.current?.closeNote()}
        />
      )}

      {hud && hud.phase === 'jumpscare' && <JumpscareOverlay />}

      {hud && (hud.phase === 'gameover' || hud.phase === 'victory') && (
        <EndOverlay
          hud={hud}
          onRestart={handleStart}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </div>
  );
}

export default App;
