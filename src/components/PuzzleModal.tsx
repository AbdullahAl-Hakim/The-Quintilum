import React, { useEffect, useRef } from 'react';
import { PuzzleRuntimeState } from '../game/types';
import { PuzzleActionPayload } from '../game/puzzles';

interface Props {
  puzzle: PuzzleRuntimeState;
  onAction: (puzzleId: string, action: PuzzleActionPayload) => void;
  onClose: () => void;
}

export const PuzzleModal: React.FC<Props> = ({ puzzle, onAction, onClose }) => {
  const holdTimerRef = useRef<number | null>(null);
  const lastHoldTickRef = useRef<number>(0);

  const stopHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const startHold = () => {
    if (puzzle.status === 'solved' || holdTimerRef.current !== null) return;
    lastHoldTickRef.current = performance.now();
    holdTimerRef.current = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.15, Math.max(0.01, (now - lastHoldTickRef.current) / 1000));
      lastHoldTickRef.current = now;
      onAction(puzzle.id, { type: 'timed_hold_step', delta: dt });
    }, 50);
  };

  useEffect(() => {
    return () => stopHold();
  }, []);

  useEffect(() => {
    if (puzzle.status === 'solved') {
      stopHold();
    }
  }, [puzzle.status]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (puzzle.kind === 'keypad' && puzzle.status !== 'solved') {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          onAction(puzzle.id, { type: 'keypad_digit', digit: e.key });
        } else if (e.code === 'Backspace') {
          e.preventDefault();
          onAction(puzzle.id, { type: 'keypad_backspace' });
        } else if (e.code === 'Enter') {
          e.preventDefault();
          onAction(puzzle.id, { type: 'keypad_submit' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [puzzle.id, puzzle.kind, puzzle.status, onAction, onClose]);

  const entered = puzzle.enteredCode ?? '';
  const pinLen = puzzle.targetCode?.length ?? 4;
  const seqCurrent = puzzle.currentSequence ?? [];
  const seqTargetLen = puzzle.targetSequence?.length ?? 4;
  const seqOptions = puzzle.sequenceOptions ?? ['V1', 'V2', 'V3', 'V4'];
  const holdPct = Math.round((puzzle.holdProgress ?? 0) * 100);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-[3px] p-4 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md border border-emerald-800/60 bg-[#0b1012] p-6 text-zinc-100 shadow-[0_25px_80px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-zinc-800 pb-3">
          <div>
            <div className="font-mono-doc text-[10px] tracking-[0.22em] text-emerald-400/90 uppercase">
              MODUL INTERAKSI • {puzzle.kind.replace('_', ' ')}
            </div>
            <h3 className="font-display mt-1 text-xl font-bold tracking-wider text-zinc-100">
              {puzzle.label}
            </h3>
          </div>
          <span
            className={`font-mono-doc px-2 py-0.5 text-[10px] tracking-widest border ${
              puzzle.status === 'solved'
                ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300'
                : 'border-amber-500/50 bg-amber-950/40 text-amber-300'
            }`}
          >
            {puzzle.status === 'solved' ? 'TERBUKA' : 'TERKUNCI'}
          </span>
        </div>

        <p className="mt-3 font-mono-doc text-xs leading-relaxed text-zinc-400">
          {puzzle.description}
        </p>

        {/* KEYPAD UI */}
        {puzzle.kind === 'keypad' && (
          <div className="mt-5">
            <div className="flex items-center justify-center gap-3 border border-emerald-900/70 bg-black/70 py-4 font-mono-doc text-3xl tracking-[0.45em] text-emerald-300">
              {Array.from({ length: pinLen }).map((_, i) => (
                <span key={i} className="inline-block w-8 text-center border-b-2 border-emerald-700/70">
                  {entered[i] ?? '•'}
                </span>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'].map((key) => (
                <button
                  key={key}
                  disabled={puzzle.status === 'solved'}
                  onClick={() => {
                    if (key === 'CLR') onAction(puzzle.id, { type: 'keypad_clear' });
                    else if (key === 'OK') onAction(puzzle.id, { type: 'keypad_submit' });
                    else onAction(puzzle.id, { type: 'keypad_digit', digit: key });
                  }}
                  className={`py-3 font-mono-doc text-sm font-bold tracking-widest transition cursor-pointer disabled:opacity-40 ${
                    key === 'OK'
                      ? 'bg-emerald-800/80 hover:bg-emerald-700 text-emerald-100 border border-emerald-500/60'
                      : key === 'CLR'
                      ? 'bg-red-950/70 hover:bg-red-900/80 text-red-200 border border-red-800/60'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700/70'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SEQUENCE / VALVE UI */}
        {puzzle.kind === 'sequence' && (
          <div className="mt-5">
            <div className="flex items-center justify-between border border-zinc-800 bg-black/60 px-3 py-2.5 font-mono-doc text-xs">
              <span className="text-zinc-400">URUTAN AKTIF:</span>
              <span className="text-emerald-300 tracking-widest">
                {seqCurrent.length > 0 ? seqCurrent.join(' → ') : 'BELUM ADA'} ({seqCurrent.length}/{seqTargetLen})
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {seqOptions.map((tok) => {
                const pressed = seqCurrent.includes(tok);
                return (
                  <button
                    key={tok}
                    disabled={puzzle.status === 'solved' || pressed}
                    onClick={() => onAction(puzzle.id, { type: 'sequence_press', token: tok })}
                    className={`py-4 font-mono-doc text-sm font-bold tracking-widest border transition cursor-pointer ${
                      pressed
                        ? 'border-emerald-500 bg-emerald-900/50 text-emerald-200'
                        : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-100'
                    }`}
                  >
                    KATUP {tok}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TIMED HOLD / CO-OP OVERRIDE UI */}
        {puzzle.kind === 'timed_hold' && (
          <div className="mt-5">
            <div className="h-4 w-full overflow-hidden border border-zinc-700 bg-black">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-75"
                style={{ width: `${holdPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between font-mono-doc text-[11px] text-zinc-400">
              <span>PROGRES OVERRIDE: {holdPct}%</span>
              {puzzle.coopBoost && <span className="text-emerald-400">CO-OP BOOST AKTIF!</span>}
            </div>

            <button
              disabled={puzzle.status === 'solved'}
              onMouseDown={startHold}
              onMouseUp={stopHold}
              onMouseLeave={stopHold}
              onTouchStart={(e) => {
                e.preventDefault();
                startHold();
              }}
              onTouchEnd={stopHold}
              className="mt-4 w-full select-none border border-amber-500/70 bg-amber-900/40 py-4 font-mono-doc text-xs font-bold tracking-[0.2em] text-amber-200 hover:bg-amber-800/50 active:bg-emerald-800/60 cursor-pointer disabled:opacity-40"
            >
              {puzzle.status === 'solved' ? 'KUNCI MAGNETIK TERPUTUS' : 'TAHAN TOMBOL INI UNTUK OVERRIDE'}
            </button>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-zinc-800 pt-3.5">
          <span className="font-mono-doc text-[10px] text-zinc-500">
            Kesalahan: {puzzle.mistakes} • [ESC] Tutup
          </span>
          <button
            onClick={onClose}
            className="font-mono-doc border border-zinc-700 bg-zinc-900 px-4 py-1.5 text-xs tracking-wider text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            TUTUP
          </button>
        </div>
      </div>
    </div>
  );
};
