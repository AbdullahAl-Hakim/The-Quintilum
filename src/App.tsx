import { useEffect, useRef, useState } from 'react';
import { BlueprintMap } from './components/BlueprintMap';
import { GameHUD } from './components/GameHUD';
import { MobileControls } from './components/MobileControls';
import { NoteModal } from './components/NoteModal';
import { PuzzleModal } from './components/PuzzleModal';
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

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#040608]">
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
          devFreezeEnemy={hud.devFreezeEnemy}
          devFullbright={hud.devFullbright}
          devUnlimitedStamina={hud.devUnlimitedStamina}
          netRole={hud.netRole}
          netStatus={hud.netStatus}
          netRoomCode={hud.netRoomCode}
          netPeerCount={hud.netPeerCount}
          netError={hud.netError}
          netLobbyMembers={hud.netLobbyMembers}
          muted={hud.muted}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectGraphics={handleSelectGraphics}
          onSelectFloor={handleSelectFloor}
          onToggleDevEnemy={() => engineRef.current?.toggleDevDisableEnemy()}
          onToggleDevFreezeEnemy={() => engineRef.current?.toggleDevFreezeEnemy()}
          onToggleDevFullbright={() => engineRef.current?.toggleDevFullbright()}
          onToggleDevUnlimitedStamina={() => engineRef.current?.toggleDevUnlimitedStamina()}
          onHostRoom={(name) => engineRef.current?.hostCoopRoom(name)}
          onJoinRoom={(code, name) => engineRef.current?.joinCoopRoom(code, name)}
          onLeaveRoom={() => engineRef.current?.leaveCoopRoom()}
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

          {/* Ergonomic Android / Touch FPS Controls (shown ONLY on coarse touchscreens) */}
          {!hud.showBlueprint && (
            <MobileControls
              hud={hud}
              onMove={(mx, my) => engineRef.current?.setTouchMove(mx, my)}
              onSprint={(active) => engineRef.current?.setTouchSprint(active)}
              onHoldBreath={(active) => engineRef.current?.setTouchHoldBreath(active)}
              onInteract={() => engineRef.current?.triggerInteract()}
              onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
              onToggleCrouch={() => engineRef.current?.toggleCrouch()}
              onThrowBottle={() => engineRef.current?.throwBottle()}
              onReloadBattery={() => engineRef.current?.reloadBattery()}
              onUseMedkit={() => engineRef.current?.useMedkit()}
            />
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
          onToggleDevFreezeEnemy={() => engineRef.current?.toggleDevFreezeEnemy()}
          onToggleDevFullbright={() => engineRef.current?.toggleDevFullbright()}
          onToggleDevUnlimitedStamina={() => engineRef.current?.toggleDevUnlimitedStamina()}
          onToggleDevGasValve={() => engineRef.current?.toggleDevGasValve()}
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

      {hud && hud.phase === 'puzzle' && hud.activePuzzle && (
        <PuzzleModal
          puzzle={hud.activePuzzle}
          onAction={(puzzleId, action) => engineRef.current?.performPuzzleAction(puzzleId, action)}
          onClose={() => engineRef.current?.closePuzzle()}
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
