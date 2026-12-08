import React, { useState } from 'react';
import {
  Headphones,
  Play,
  RotateCcw,
  ShieldAlert,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DIFFICULTY_CONFIGS, Difficulty, FloorId, GraphicsQuality, HudSnapshot } from '../game/types';

const GRAPHICS_OPTIONS: { id: GraphicsQuality; label: string }[] = [
  { id: 'low', label: 'RENDAH' },
  { id: 'medium', label: 'SEDANG' },
  { id: 'high', label: 'TINGGI' },
];

const FLOOR_OPTIONS: { id: FloorId; label: string }[] = [
  { id: 'floor3', label: 'LANTAI 3 (LAB RISET)' },
  { id: 'floor2', label: 'LANTAI 2 (BANGSAL RS)' },
  { id: 'floor1', label: 'LANTAI 1 (BASEMENT)' },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

interface TitleProps {
  difficulty: Difficulty;
  graphicsQuality: GraphicsQuality;
  floorId: FloorId;
  netRole: 'offline' | 'host' | 'client';
  netStatus: 'idle' | 'connecting' | 'waiting' | 'connected' | 'error';
  netRoomCode: string;
  netPeerCount: number;
  netError: string | null;
  muted: boolean;
  onSelectDifficulty: (d: Difficulty) => void;
  onSelectGraphics: (q: GraphicsQuality) => void;
  onSelectFloor: (f: FloorId) => void;
  onHostRoom: () => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onStart: () => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleProps> = ({
  difficulty,
  graphicsQuality,
  floorId,
  netRole,
  netStatus,
  netRoomCode,
  netPeerCount,
  netError,
  muted,
  onSelectDifficulty,
  onSelectGraphics,
  onSelectFloor,
  onHostRoom,
  onJoinRoom,
  onLeaveRoom,
  onStart,
  onToggleMute,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const cfg = DIFFICULTY_CONFIGS[difficulty];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between safe-pad-all lg:p-10 pointer-events-auto">
      {/* Subtle framing gradient so text pops while live 3D hallway shines right through the center */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 55% 48%, rgba(4,7,9,0.12) 0%, rgba(4,6,8,0.72) 72%, rgba(2,4,5,0.94) 100%)',
        }}
      />
      <div className="film-grain-overlay animate-grain pointer-events-none fixed -inset-6 opacity-15" />

      {/* Top row */}
      <div className="relative flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-2 font-mono-doc text-[10px] sm:text-[11px] tracking-[0.22em] text-zinc-400">
          <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />
          <span>REC • 14.11.1987</span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1.5 font-mono-doc text-[10px] tracking-[0.16em] text-zinc-400">
            <Headphones className="h-3.5 w-3.5 text-zinc-400" />
            DISARANKAN HEADPHONE
          </span>
          <button
            onClick={onToggleMute}
            className="border border-zinc-700/70 bg-black/50 p-2 text-zinc-300 hover:border-zinc-400 hover:text-white active:scale-95 transition cursor-pointer"
            title={muted ? 'Aktifkan Audio' : 'Bisukan Audio'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Content: 2-column compact landscape on Android/short screens, classic left-anchored on tall desktop */}
      <div className="relative my-auto grid grid-cols-1 [@media(max-height:520px)]:grid-cols-[1.05fr_1fr] [@media(max-height:520px)]:items-center [@media(max-height:520px)]:gap-5 gap-0 max-w-5xl w-full touch-scroll-y max-h-[84dvh] pr-0.5">
        {/* Left: Title + Story + Primary CTA */}
        <div className="max-w-xl">
          <div className="font-mono-doc text-[9.5px] sm:text-[11px] tracking-[0.26em] sm:tracking-[0.34em] text-cyan-400/85 uppercase truncate">
            THE QUINTILUM •{' '}
            {floorId === 'floor1'
              ? 'LANTAI 1: BASEMENT UTILITAS'
              : floorId === 'floor2'
              ? 'LANTAI 2: BANGSAL RS'
              : 'LANTAI 3: LAB RISET'}
          </div>
          <h1 className="font-display animate-tube-flicker mt-1.5 text-5xl sm:text-7xl lg:text-8xl [@media(max-height:520px)]:text-4xl font-bold tracking-[0.14em] text-[#eceae0] drop-shadow-[0_10px_40px_rgba(0,0,0,0.95)] leading-none">
            THE <span className="text-red-500">QUINTILUM</span>
          </h1>
          <p className="mt-2.5 sm:mt-4 [@media(max-height:520px)]:mt-2 max-w-md text-xs sm:text-sm [@media(max-height:520px)]:text-[11px] text-zinc-300/85 leading-relaxed">
            Pasang 4 sekering daya untuk membuka gerbang Tangga Turun. Jelajahi Lantai 3 hingga Lantai 1 tanpa terdeteksi Entitas 09.
          </p>

          {/* Primary CTA shown directly under title on compact landscape */}
          <div className="hidden [@media(max-height:520px)]:flex items-center gap-3 mt-3.5">
            <button
              onClick={onStart}
              disabled={netRole === 'client'}
              className={`group relative inline-flex items-center gap-2.5 border px-6 py-2.5 font-display text-lg font-semibold tracking-[0.2em] active:scale-95 transition ${
                netRole === 'client'
                  ? 'border-zinc-700 bg-zinc-900/70 text-zinc-500 cursor-not-allowed'
                  : 'border-[#e5e2d5]/80 bg-[#e5e2d5] text-[#090b0c] shadow-[0_0_30px_rgba(255,245,220,0.16)] active:bg-red-600 active:text-white cursor-pointer'
              }`}
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{netRole === 'host' ? 'MULAI CO-OP' : netRole === 'client' ? 'MENUNGGU HOST' : 'MULAI'}</span>
            </button>
          </div>
        </div>

        {/* Right / Below: Settings & Co-op Panel */}
        <div className="[@media(max-height:520px)]:border [@media(max-height:520px)]:border-zinc-800/80 [@media(max-height:520px)]:bg-black/55 [@media(max-height:520px)]:p-3 [@media(max-height:520px)]:backdrop-blur-xs max-w-xl">
          {/* Compact Difficulty Pills */}
          <div className="mt-6 [@media(max-height:520px)]:mt-0 flex flex-wrap items-center gap-1.5 sm:gap-2">
            {(['normal', 'nightmare'] as Difficulty[]).map((id) => {
              const active = difficulty === id;
              const d = DIFFICULTY_CONFIGS[id];
              return (
                <button
                  key={id}
                  onClick={() => onSelectDifficulty(id)}
                  className={`font-mono-doc border px-3 py-1.5 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1 text-[10.5px] sm:text-[11px] tracking-[0.14em] transition cursor-pointer ${
                    active
                      ? id === 'nightmare'
                        ? 'border-red-500 bg-red-950/75 text-red-100'
                        : 'border-emerald-400/80 bg-emerald-950/65 text-emerald-100'
                      : 'border-zinc-700/80 bg-black/45 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
            <span className="ml-1 font-mono-doc text-[10px] text-zinc-400 [@media(max-height:520px)]:hidden">
              {cfg.subtitle}
            </span>
          </div>

          {/* Starting Floor Selector */}
          <div className="mt-3 [@media(max-height:520px)]:mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="font-mono-doc text-[9.5px] sm:text-[10px] tracking-[0.16em] text-zinc-500 uppercase mr-0.5">
              Lantai:
            </span>
            {FLOOR_OPTIONS.map((opt) => {
              const active = floorId === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onSelectFloor(opt.id)}
                  className={`font-mono-doc border px-2 py-1 text-[9.5px] sm:text-[10px] tracking-[0.1em] transition cursor-pointer ${
                    active
                      ? 'border-amber-400/80 bg-amber-950/60 text-amber-100'
                      : 'border-zinc-800 bg-black/45 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Graphics Quality Preset */}
          <div className="mt-3 [@media(max-height:520px)]:mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="font-mono-doc text-[9.5px] sm:text-[10px] tracking-[0.16em] text-zinc-500 uppercase mr-0.5">
              Grafis:
            </span>
            {GRAPHICS_OPTIONS.map((opt) => {
              const active = graphicsQuality === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onSelectGraphics(opt.id)}
                  className={`font-mono-doc border px-2.5 py-1 text-[9.5px] sm:text-[10px] tracking-[0.12em] transition cursor-pointer ${
                    active
                      ? 'border-sky-400/80 bg-sky-950/60 text-sky-100'
                      : 'border-zinc-800 bg-black/45 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Co-op P2P Multiplayer (HP <-> Laptop) */}
          <div className="mt-3 [@media(max-height:520px)]:mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2 border border-zinc-800/80 bg-black/50 px-2.5 py-1.5 sm:px-3 sm:py-2 max-w-xl">
            <span className="font-mono-doc text-[9.5px] sm:text-[10px] tracking-[0.16em] text-emerald-400/90 uppercase mr-0.5">
              Co-op P2P:
            </span>
            {netRole === 'offline' ? (
              <>
                <button
                  onClick={onHostRoom}
                  className="font-mono-doc border border-emerald-700/80 bg-emerald-950/60 px-2.5 py-1 text-[10px] tracking-[0.1em] text-emerald-100 hover:border-emerald-400 active:scale-95 transition cursor-pointer"
                >
                  BUAT ROOM
                </button>
                <div className="flex items-center gap-1">
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 8))}
                    placeholder="KODE"
                    className="w-18 sm:w-20 border border-zinc-700 bg-zinc-950/90 px-2 py-1 font-mono-doc text-[11px] tracking-[0.14em] text-zinc-100 uppercase outline-none focus:border-emerald-400"
                  />
                  <button
                    onClick={() => onJoinRoom(joinCode)}
                    className="font-mono-doc border border-zinc-700 bg-zinc-900/80 px-2.5 py-1 text-[10px] tracking-[0.1em] text-zinc-200 hover:border-emerald-400 hover:text-white active:scale-95 transition cursor-pointer"
                  >
                    GABUNG
                  </button>
                </div>
              </>
            ) : netRole === 'host' ? (
              <>
                <span className="font-mono-doc text-xs font-semibold tracking-[0.18em] text-amber-300 bg-amber-950/50 border border-amber-500/40 px-2 py-0.5">
                  QNT-{netRoomCode}
                </span>
                <span className="font-mono-doc text-[10px] text-zinc-300">
                  {netPeerCount > 0 ? `${netPeerCount} Rekan Terhubung!` : 'Menunggu rekan...'}
                </span>
                <button
                  onClick={onLeaveRoom}
                  className="ml-auto font-mono-doc border border-red-800/70 bg-red-950/50 px-2 py-0.5 text-[10px] text-red-200 hover:border-red-500 cursor-pointer"
                >
                  BATAL
                </button>
              </>
            ) : (
              <>
                <span className="font-mono-doc text-[10.5px] text-emerald-300">
                  {netStatus === 'connected'
                    ? `Terhubung QNT-${netRoomCode} — Menunggu Host...`
                    : `Menghubungkan QNT-${netRoomCode}...`}
                </span>
                <button
                  onClick={onLeaveRoom}
                  className="ml-auto font-mono-doc border border-red-800/70 bg-red-950/50 px-2 py-0.5 text-[10px] text-red-200 hover:border-red-500 cursor-pointer"
                >
                  KELUAR
                </button>
              </>
            )}
            {netError && (
              <div className="w-full font-mono-doc text-[10px] text-red-400 mt-0.5">
                {netError}
              </div>
            )}
          </div>

          {/* Bold Primary CTA (Desktop / Tall Screens) */}
          <div className="mt-5 flex [@media(max-height:520px)]:hidden items-center gap-4">
            <button
              onClick={onStart}
              disabled={netRole === 'client'}
              className={`group relative inline-flex items-center gap-3 border px-8 py-3.5 font-display text-xl font-semibold tracking-[0.22em] transition ${
                netRole === 'client'
                  ? 'border-zinc-700 bg-zinc-900/70 text-zinc-500 cursor-not-allowed'
                  : 'border-[#e5e2d5]/80 bg-[#e5e2d5] text-[#090b0c] shadow-[0_0_40px_rgba(255,245,220,0.16)] hover:bg-red-600 hover:border-red-500 hover:text-white cursor-pointer'
              }`}
            >
              <Play className="h-5 w-5 fill-current" />
              <span>{netRole === 'host' ? 'MULAI CO-OP' : netRole === 'client' ? 'MENUNGGU HOST' : 'MULAI'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom minimalist keybind strip (Desktop only; compact touch hint on Android) */}
      <div className="relative shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-2 sm:pt-3.5 font-mono-doc text-[9.5px] sm:text-[10px] tracking-[0.1em] text-zinc-400">
        <div className="hidden [@media(pointer:fine)]:flex flex-wrap items-center gap-x-4 gap-y-1">
          <span><strong className="text-zinc-200">WASD</strong> Jalan</span>
          <span><strong className="text-zinc-200">SHIFT</strong> Lari</span>
          <span><strong className="text-zinc-200">C</strong> Jongkok</span>
          <span><strong className="text-zinc-200">F</strong> Senter</span>
          <span><strong className="text-zinc-200">E</strong> Interaksi / Sembunyi</span>
          <span><strong className="text-zinc-200">G</strong> Lempar Botol</span>
          <span><strong className="text-zinc-200">SPASI</strong> Tahan Napas</span>
          <span><strong className="text-zinc-200">TAB</strong> Denah</span>
        </div>
        <div className="hidden [@media(pointer:coarse)]:flex items-center gap-x-3 text-zinc-400">
          <span><strong className="text-zinc-200">Kiri</strong> Joystick &amp; Lari</span>
          <span><strong className="text-zinc-200">Geser Layar</strong> Kamera</span>
          <span><strong className="text-zinc-200">Kanan</strong> Aksi &amp; Senter</span>
        </div>
        <span className="text-zinc-500">WebGL 3D • AI Adaptif</span>
      </div>
    </div>
  );
};

interface PauseProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onToggleMute: () => void;
  onSelectGraphics: (q: GraphicsQuality) => void;
}

export const PauseOverlay: React.FC<PauseProps> = ({
  hud,
  onResume,
  onRestart,
  onTitle,
  onToggleMute,
  onSelectGraphics,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 backdrop-blur-xs safe-pad-all pointer-events-auto">
      <div className="w-full max-w-md [@media(max-height:520px)]:max-w-2xl max-h-[92dvh] touch-scroll-y border border-zinc-700/70 bg-[#0a0f11]/95 p-5 sm:p-7 [@media(max-height:520px)]:p-4 shadow-[0_20px_70px_rgba(0,0,0,0.95)]">
        <div className="grid grid-cols-1 [@media(max-height:520px)]:grid-cols-[1fr_1.15fr] [@media(max-height:520px)]:gap-5">
          {/* Left column: Header, Actions, Graphics */}
          <div>
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
              <div>
                <div className="font-mono-doc text-[10px] tracking-[0.22em] text-zinc-500">
                  {DIFFICULTY_CONFIGS[hud.difficulty].label} • {formatTime(hud.stats.elapsedSeconds)}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl tracking-[0.16em] text-zinc-100">
                  DIJEDA
                </h2>
              </div>
              <button
                onClick={onToggleMute}
                className="border border-zinc-700 px-2.5 py-2 text-zinc-300 hover:border-zinc-400 hover:text-white active:scale-95 transition cursor-pointer"
              >
                {hud.muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>

            {/* Action buttons */}
            <div className="mt-3.5 sm:mt-5 space-y-2">
              <button
                onClick={onResume}
                className="w-full bg-zinc-100 py-2 sm:py-2.5 font-display text-base sm:text-lg tracking-[0.18em] text-zinc-950 hover:bg-emerald-400 active:scale-[0.98] transition cursor-pointer"
              >
                LANJUTKAN
              </button>
              <button
                onClick={onRestart}
                className="w-full border border-zinc-700 bg-black/40 py-2 sm:py-2.5 font-display text-sm sm:text-base tracking-[0.16em] text-zinc-200 hover:border-zinc-400 hover:text-white active:scale-[0.98] transition cursor-pointer"
              >
                ULANGI (ACAK ITEM BARU)
              </button>
              <button
                onClick={onTitle}
                className="w-full border border-zinc-800 py-1.5 sm:py-2 font-mono-doc text-[11px] sm:text-xs tracking-[0.14em] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200 active:scale-[0.98] transition cursor-pointer"
              >
                KEMBALI KE MENU UTAMA
              </button>
            </div>

            {/* Graphics Quality Switcher */}
            <div className="mt-3.5 flex items-center justify-between border-t border-zinc-800 pt-3">
              <span className="font-mono-doc text-[9.5px] sm:text-[10px] tracking-[0.18em] text-zinc-500 uppercase">
                Grafis
              </span>
              <div className="flex items-center gap-1.5">
                {GRAPHICS_OPTIONS.map((opt) => {
                  const active = hud.graphicsQuality === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => onSelectGraphics(opt.id)}
                      className={`font-mono-doc border px-2 py-1 text-[10px] tracking-[0.12em] transition cursor-pointer ${
                        active
                          ? 'border-sky-400/80 bg-sky-950/60 text-sky-100'
                          : 'border-zinc-800 bg-black/40 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right column: Controls (Touch on mobile, Keyboard on desktop) */}
          <div className="mt-5 [@media(max-height:520px)]:mt-0 border-t [@media(max-height:520px)]:border-t-0 [@media(max-height:520px)]:border-l border-zinc-800 pt-4 [@media(max-height:520px)]:pt-0 [@media(max-height:520px)]:pl-5">
            <div className="mb-2 font-mono-doc text-[10px] tracking-[0.22em] text-zinc-500 uppercase">
              Kontrol &amp; Mekanik
            </div>
            {/* Desktop keyboard list */}
            <div className="hidden [@media(pointer:fine)]:grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono-doc text-[11px] text-zinc-300">
              <div><span className="text-emerald-400">WASD</span> — Bergerak</div>
              <div><span className="text-emerald-400">SHIFT</span> — Lari (Berisik)</div>
              <div><span className="text-emerald-400">C / CTRL</span> — Jongkok (Senyap)</div>
              <div><span className="text-emerald-400">F</span> — Senter On/Off</div>
              <div><span className="text-emerald-400">R</span> — Ganti Baterai</div>
              <div><span className="text-emerald-400">E</span> — Ambil / Pintu / Loker</div>
              <div><span className="text-emerald-400">G / RMB</span> — Lempar Botol</div>
              <div><span className="text-emerald-400">SPASI</span> — Tahan Napas</div>
              <div><span className="text-emerald-400">TAB / M</span> — Denah Evakuasi</div>
              <div><span className="text-emerald-400">H</span> — Gunakan P3K</div>
            </div>
            {/* Android / Touch control guide */}
            <div className="hidden [@media(pointer:coarse)]:grid grid-cols-1 gap-y-1.5 font-mono-doc text-[11px] text-zinc-300">
              <div><span className="text-emerald-400">Joystick Kiri</span> — Jalan (dorong penuh untuk Lari)</div>
              <div><span className="text-emerald-400">Geser Layar</span> — Putar kamera 360°</div>
              <div><span className="text-emerald-400">Tombol Tangan</span> — Ambil item / Pintu / Loker</div>
              <div><span className="text-emerald-400">Senter / Jongkok</span> — Hemat baterai &amp; jalan senyap</div>
              <div><span className="text-emerald-400">Botol / Baterai / P3K</span> — Kelola perlengkapan</div>
              <div><span className="text-emerald-400">Tahan Napas</span> — Tekan tahan saat sembunyi di loker</div>
              <div><span className="text-emerald-400">Ikon Peta (Atas)</span> — Buka Denah Evakuasi</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const JumpscareOverlay: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden animate-scare-shake">
      <div
        className="fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(255,40,30,0.08) 18%, rgba(155,8,8,0.82) 100%)',
        }}
      />
      <div className="film-grain-overlay animate-grain fixed -inset-8 opacity-45" />
      <div className="scanlines fixed inset-0 opacity-60" />
    </div>
  );
};

interface EndProps {
  hud: HudSnapshot;
  onRestart: () => void;
  onTitle: () => void;
}

export const EndOverlay: React.FC<EndProps> = ({ hud, onRestart, onTitle }) => {
  const won = hud.phase === 'victory';
  const st = hud.stats;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/84 backdrop-blur-sm safe-pad-all pointer-events-auto">
      <div
        className={`w-full max-w-lg [@media(max-height:520px)]:max-w-xl max-h-[92dvh] touch-scroll-y border p-6 sm:p-8 [@media(max-height:520px)]:p-4 shadow-[0_25px_90px_rgba(0,0,0,0.96)] ${
          won
            ? 'border-emerald-500/50 bg-[#081210]/95'
            : 'border-red-700/60 bg-[#120708]/95'
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-3 [@media(max-height:520px)]:pb-2">
          <div>
            <div
              className={`inline-flex items-center gap-1.5 font-mono-doc text-[10px] sm:text-[10.5px] tracking-[0.24em] uppercase ${
                won ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {won ? (
                <>
                  <Trophy className="h-3.5 w-3.5" /> EVAKUASI BERHASIL
                </>
              ) : (
                <>
                  <ShieldAlert className="h-3.5 w-3.5" /> SINYAL TERPUTUS
                </>
              )}
            </div>
            <h2 className="font-display mt-1 text-3xl sm:text-5xl [@media(max-height:520px)]:text-3xl font-bold tracking-[0.14em] text-zinc-100">
              {won ? 'KAU SELAMAT' : 'TERTANGKAP'}
            </h2>
            <p className="mt-1 font-mono-doc text-[11px] sm:text-xs text-zinc-400">
              {won
                ? `Berhasil lolos dari Bangsal 09 (${DIFFICULTY_CONFIGS[hud.difficulty].label}).`
                : st.causeOfDeath}
            </p>
          </div>

          {won && (
            <div className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 flex-col items-center justify-center border-2 border-emerald-400/80 bg-emerald-950/60">
              <span className="font-mono-doc text-[8.5px] tracking-widest text-emerald-300">
                NILAI
              </span>
              <span className="font-display text-2xl sm:text-3xl font-bold leading-none text-emerald-200">
                {st.rating}
              </span>
            </div>
          )}
        </div>

        {/* Run statistics */}
        <div className="mt-4 [@media(max-height:520px)]:mt-2.5 grid grid-cols-3 [@media(max-height:520px)]:grid-cols-6 gap-2 font-mono-doc">
          <StatBox label="WAKTU" value={formatTime(st.elapsedSeconds)} />
          <StatBox label="SEKERING" value={`${st.fusesInstalled}/${hud.fusesTotal}`} />
          <StatBox label="ARSIP" value={`${st.notesFound}/${st.totalNotes}`} />
          <StatBox label="TERDETEKSI" value={`${st.timesSpotted}×`} />
          <StatBox label="SEMBUNYI" value={`${st.timesHid}×`} />
          <StatBox label="BOTOL" value={`${st.bottlesThrown}×`} />
        </div>

        {!won && (
          <div className="mt-3.5 [@media(max-height:520px)]:mt-2.5 border-l-2 border-amber-500/70 bg-black/35 px-3 py-1.5 sm:py-2 font-mono-doc text-[10.5px] sm:text-[11px] text-zinc-300">
            Tips: Matikan senter saat mendekat, tutup pintu untuk memperlambat kejaran, atau lempar botol kaca untuk mengecoh Entitas 09.
          </div>
        )}

        <div className="mt-5 [@media(max-height:520px)]:mt-3 flex flex-row gap-2.5">
          <button
            onClick={onRestart}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 sm:py-3 font-display text-base sm:text-lg tracking-[0.18em] active:scale-[0.98] transition cursor-pointer ${
              won
                ? 'bg-emerald-400 text-zinc-950 hover:bg-emerald-300'
                : 'bg-red-600 text-white hover:bg-red-500'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>MAIN LAGI</span>
          </button>
          <button
            onClick={onTitle}
            className="border border-zinc-700 px-4 sm:px-5 py-2.5 sm:py-3 font-mono-doc text-[11px] sm:text-xs tracking-[0.15em] text-zinc-300 hover:border-zinc-400 hover:text-white active:scale-[0.98] transition cursor-pointer"
          >
            MENU UTAMA
          </button>
        </div>
      </div>
    </div>
  );
};

const StatBox: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="border border-zinc-800/90 bg-black/40 px-2 py-2 [@media(max-height:520px)]:py-1.5 text-center">
    <div className="text-[8.5px] sm:text-[9.5px] tracking-[0.14em] text-zinc-500">{label}</div>
    <div className="mt-0.5 text-sm sm:text-base font-semibold text-zinc-100">{value}</div>
  </div>
);
