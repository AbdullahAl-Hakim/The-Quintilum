import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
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
  devDisableEnemy: boolean;
  devFreezeEnemy: boolean;
  devFullbright: boolean;
  devUnlimitedStamina: boolean;
  netRole: 'offline' | 'host' | 'client';
  netStatus: 'idle' | 'connecting' | 'waiting' | 'connected' | 'error';
  netRoomCode: string;
  netPeerCount: number;
  netError: string | null;
  netLobbyMembers: { id: string; name: string; isHost: boolean }[];
  muted: boolean;
  onSelectDifficulty: (d: Difficulty) => void;
  onSelectGraphics: (q: GraphicsQuality) => void;
  onSelectFloor: (f: FloorId) => void;
  onToggleDevEnemy: () => void;
  onToggleDevFreezeEnemy: () => void;
  onToggleDevFullbright: () => void;
  onToggleDevUnlimitedStamina: () => void;
  onHostRoom: (playerName: string) => void;
  onJoinRoom: (code: string, playerName: string) => void;
  onLeaveRoom: () => void;
  onStart: () => void;
  onToggleMute: () => void;
}

const NAME_STORAGE_KEY = 'quintilum_player_name';

export const TitleOverlay: React.FC<TitleProps> = ({
  difficulty,
  graphicsQuality,
  floorId,
  devDisableEnemy,
  devFreezeEnemy,
  devFullbright,
  devUnlimitedStamina,
  netRole,
  netStatus,
  netRoomCode,
  netPeerCount,
  netError,
  netLobbyMembers,
  muted,
  onSelectDifficulty,
  onSelectGraphics,
  onSelectFloor,
  onToggleDevEnemy,
  onToggleDevFreezeEnemy,
  onToggleDevFullbright,
  onToggleDevUnlimitedStamina,
  onHostRoom,
  onJoinRoom,
  onLeaveRoom,
  onStart,
  onToggleMute,
}) => {
  const [screen, setScreen] = useState<'main' | 'single' | 'multi' | 'settings'>(
    netRole !== 'offline' ? 'multi' : 'main'
  );
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem(NAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const cfg = DIFFICULTY_CONFIGS[difficulty];

  useEffect(() => {
    if (netRole !== 'offline') setScreen('multi');
  }, [netRole]);

  const handleNameChange = (val: string) => {
    const clean = val.slice(0, 16);
    setPlayerName(clean);
    try {
      localStorage.setItem(NAME_STORAGE_KEY, clean);
    } catch {
      // ignore storage quota errors
    }
  };

  const handleCopyRoomCode = () => {
    if (!netRoomCode) return;
    navigator.clipboard?.writeText(netRoomCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const displayProfile = playerName.trim() || 'Survivor';
  const isDevMode = import.meta.env.DEV;

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-8 [@media(max-height:500px)]:py-3 pointer-events-auto overflow-y-auto"
      style={{
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
    >
      {/* Deep horror spotlight vignette — left dark for crisp typography, right open to live 3D hallway */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 72% 48%, rgba(6,4,4,0.06) 0%, rgba(4,2,3,0.78) 58%, rgba(1,1,1,0.97) 100%)',
        }}
      />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(2,1,1,0.92) 0%, rgba(14,2,3,0.68) 38%, transparent 74%)',
        }}
      />
      <div className="film-grain-overlay animate-grain pointer-events-none fixed -inset-6 opacity-20" />

      {/* Top Minimal Header (BEHOLD style: Profile top-left, Mute top-right) */}
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-3 font-mono-doc text-[11px] tracking-[0.14em] text-zinc-400">
          <span>
            Profil: <strong className="text-zinc-200">{displayProfile}</strong>
          </span>
          <span className="text-zinc-700">•</span>
          <span className="inline-flex items-center gap-1.5 text-red-500/80 text-[10px] tracking-[0.22em]">
            <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-pulse" />
            REC 1987
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 font-mono-doc text-[10px] tracking-[0.18em] text-zinc-500">
            <Headphones className="h-3.5 w-3.5 text-red-600/75" />
            HEADPHONE
          </span>
          <button
            onClick={onToggleMute}
            className="border border-zinc-800 bg-black/60 p-2 text-zinc-400 hover:border-red-700 hover:text-zinc-100 transition cursor-pointer"
            title={muted ? 'Aktifkan Audio' : 'Bisukan Audio'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-red-500" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Left-Anchored Horror Logo + Vertical Minimal Menu (BEHOLD / Relik Terkutuk Aesthetic — Desktop & Android Landscape) */}
      <div className="relative my-auto py-2 sm:py-4 max-w-md sm:pl-4 [@media(max-height:500px)]:py-1 [@media(max-height:500px)]:max-w-lg">
        <div className="font-typewriter text-[10px] sm:text-[10.5px] tracking-[0.34em] text-zinc-500 uppercase">
          HOROR SURVIVAL 3D
        </div>
        <h1
          className="font-horror animate-tube-flicker mt-1 text-5xl sm:text-7xl lg:text-8xl [@media(max-height:500px)]:text-4xl tracking-[0.06em] text-[#d91616] leading-[0.95] select-none"
          style={{
            textShadow:
              '0 0 26px rgba(220, 20, 20, 0.85), 0 0 60px rgba(160, 0, 0, 0.48), 0 6px 18px rgba(0, 0, 0, 0.95)',
          }}
        >
          THE QUINTILUM
        </h1>

        {/* ========== SCREEN 1: MAIN VERTICAL MENU ========== */}
        {screen === 'main' && (
          <div className="mt-7 sm:mt-9 [@media(max-height:500px)]:mt-4 flex flex-col items-start gap-3 sm:gap-3.5 [@media(max-height:500px)]:gap-2">
            <button
              onClick={() => setScreen('single')}
              className="group font-horror text-3xl sm:text-4xl [@media(max-height:500px)]:text-2xl tracking-[0.12em] text-[#e6e1d5] hover:text-[#ef1e1e] active:text-[#ef1e1e] hover:translate-x-2 transition-all duration-150 cursor-pointer py-0.5"
              style={{ textShadow: '0 4px 16px rgba(0,0,0,0.95)' }}
            >
              SINGLE PLAYER
            </button>
            <button
              onClick={() => setScreen('multi')}
              className="group font-horror text-3xl sm:text-4xl [@media(max-height:500px)]:text-2xl tracking-[0.12em] text-[#e6e1d5] hover:text-[#ef1e1e] active:text-[#ef1e1e] hover:translate-x-2 transition-all duration-150 cursor-pointer py-0.5"
              style={{ textShadow: '0 4px 16px rgba(0,0,0,0.95)' }}
            >
              MULTIPLAYER
            </button>
            <button
              onClick={() => setScreen('settings')}
              className="group font-horror text-3xl sm:text-4xl [@media(max-height:500px)]:text-2xl tracking-[0.12em] text-[#e6e1d5] hover:text-[#ef1e1e] active:text-[#ef1e1e] hover:translate-x-2 transition-all duration-150 cursor-pointer py-0.5"
              style={{ textShadow: '0 4px 16px rgba(0,0,0,0.95)' }}
            >
              PENGATURAN
            </button>
          </div>
        )}

        {/* ========== SCREEN 2: SINGLE PLAYER SETUP ========== */}
        {screen === 'single' && (
          <div className="mt-5 sm:mt-7 [@media(max-height:500px)]:mt-3 space-y-4 [@media(max-height:500px)]:space-y-2.5">
            <p className="font-typewriter text-xs text-zinc-400 leading-relaxed [@media(max-height:500px)]:hidden">
              Jelajahi 3 lantai fasilitas karantina dan temukan jalan keluar tanpa terdeteksi Entitas 09.
            </p>

            {/* Difficulty */}
            <div className="space-y-2">
              <div className="font-typewriter text-[10px] tracking-[0.24em] text-zinc-500 uppercase">
                TINGKAT KESULITAN
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {(['normal', 'nightmare'] as Difficulty[]).map((id) => {
                  const active = difficulty === id;
                  const d = DIFFICULTY_CONFIGS[id];
                  return (
                    <button
                      key={id}
                      onClick={() => onSelectDifficulty(id)}
                      className={`border px-3.5 py-2.5 text-left transition cursor-pointer ${
                        active
                          ? 'border-red-600 bg-red-950/50 text-[#f3eee2] shadow-[0_0_22px_rgba(185,28,28,0.32)]'
                          : 'border-zinc-800/90 bg-black/55 text-zinc-500 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      <div className="font-typewriter text-xs tracking-[0.18em]">{d.label}</div>
                      <div className="mt-0.5 font-mono-doc text-[9.5px] opacity-75">{d.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Starting Floor */}
            <div className="space-y-2">
              <div className="font-typewriter text-[10px] tracking-[0.24em] text-zinc-500 uppercase">
                LANTAI AWAL
              </div>
              <div className="flex flex-wrap gap-2">
                {FLOOR_OPTIONS.map((opt) => {
                  const active = floorId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => onSelectFloor(opt.id)}
                      className={`font-mono-doc border px-2.5 py-1.5 text-[10px] tracking-[0.12em] transition cursor-pointer ${
                        active
                          ? 'border-red-600 bg-red-950/50 text-[#f3eee2]'
                          : 'border-zinc-800 bg-black/55 text-zinc-500 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 pt-1">
              <button
                onClick={onStart}
                className="inline-flex items-center gap-3 border border-red-700/90 bg-gradient-to-b from-red-950/90 to-[#1a0404] px-8 py-3 font-typewriter text-sm tracking-[0.24em] text-[#f3eee2] shadow-[0_0_32px_rgba(185,28,28,0.35)] hover:border-red-500 hover:from-red-800 hover:to-red-950 transition cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                MASUK KE KEGELAPAN
              </button>

              <button
                onClick={() => setScreen('main')}
                className="inline-flex items-center gap-1.5 font-horror text-2xl tracking-[0.12em] text-zinc-400 hover:text-red-500 transition cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                KEMBALI
              </button>
            </div>
          </div>
        )}

        {/* ========== SCREEN 3: SIMPLE MULTIPLAYER LOBBY ========== */}
        {screen === 'multi' && (
          <div className="mt-6 space-y-4">
            <div className="font-typewriter text-xs tracking-[0.24em] text-red-400/90 uppercase">
              LOBBY MULTIPLAYER (CO-OP P2P)
            </div>

            {netRole === 'offline' ? (
              <div className="space-y-4 border border-zinc-800/85 bg-black/70 p-4 backdrop-blur-sm">
                {/* Custom Player Name */}
                <div className="space-y-1.5">
                  <label className="block font-typewriter text-[10.5px] tracking-[0.2em] text-zinc-400 uppercase">
                    NAMA PEMAIN
                  </label>
                  <input
                    value={playerName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Masukkan namamu..."
                    maxLength={16}
                    className="w-full border border-zinc-700/90 bg-zinc-950/95 px-3 py-2 font-mono-doc text-xs tracking-[0.12em] text-[#f3eee2] placeholder:text-zinc-600 outline-none focus:border-red-500"
                  />
                </div>

                {/* Create Room */}
                <button
                  onClick={() => onHostRoom(playerName)}
                  className="w-full border border-red-700/90 bg-red-950/65 py-2.5 font-typewriter text-xs tracking-[0.22em] text-[#f3eee2] hover:bg-red-800/80 hover:border-red-500 transition cursor-pointer"
                >
                  BUAT ROOM BARU
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-zinc-800" />
                  <span className="font-mono-doc text-[10px] tracking-[0.2em] text-zinc-600">ATAU</span>
                  <div className="h-px flex-1 bg-zinc-800" />
                </div>

                {/* Join Room */}
                <div className="flex gap-2">
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 8))}
                    placeholder="KODE ROOM (CONTOH: AB12)"
                    className="flex-1 border border-zinc-700/90 bg-zinc-950/95 px-3 py-2 font-mono-doc text-xs tracking-[0.18em] text-zinc-100 uppercase placeholder:text-zinc-600 outline-none focus:border-red-500"
                  />
                  <button
                    onClick={() => onJoinRoom(joinCode, playerName)}
                    className="border border-zinc-600 bg-zinc-900/90 px-4 py-2 font-typewriter text-xs tracking-[0.18em] text-zinc-200 hover:border-red-500 hover:text-white transition cursor-pointer"
                  >
                    GABUNG
                  </button>
                </div>

                {netError && (
                  <div className="font-mono-doc text-[11px] text-red-400">{netError}</div>
                )}
              </div>
            ) : (
              /* Active Room Lobby with Live Player Roster */
              <div className="space-y-4 border border-red-900/60 bg-black/75 p-4 backdrop-blur-sm">
                {/* Room Code Header */}
                <div className="flex items-center justify-between border-b border-zinc-800/90 pb-3">
                  <div>
                    <div className="font-mono-doc text-[9.5px] tracking-[0.22em] text-zinc-500 uppercase">
                      KODE ROOM
                    </div>
                    <div className="mt-0.5 font-mono-doc text-xl font-bold tracking-[0.24em] text-red-400">
                      {netRoomCode}
                    </div>
                  </div>
                  <button
                    onClick={handleCopyRoomCode}
                    className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono-doc text-[10px] tracking-[0.14em] text-zinc-300 hover:border-red-500 hover:text-white transition cursor-pointer"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCode ? 'TERSALIN' : 'SALIN KODE'}
                  </button>
                </div>

                {/* Live Lobby Roster */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-mono-doc text-[10px] tracking-[0.2em] text-zinc-400 uppercase">
                    <span>PEMAIN DI LOBBY ({netLobbyMembers.length})</span>
                    <span className="text-zinc-500">
                      {netStatus === 'connected' ? 'TERHUBUNG' : 'MENUNGGU...'}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {netLobbyMembers.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between border border-zinc-800/80 bg-zinc-950/80 px-3 py-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                          <span className="font-mono-doc text-xs font-semibold tracking-[0.12em] text-[#ece8dc]">
                            {m.name}
                          </span>
                        </div>
                        <span
                          className={`font-mono-doc text-[9.5px] tracking-[0.16em] px-2 py-0.5 border ${
                            m.isHost
                              ? 'border-red-700/80 bg-red-950/60 text-red-300'
                              : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                          }`}
                        >
                          {m.isHost ? 'HOST' : 'SIAP'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Host Match Settings */}
                {netRole === 'host' && (
                  <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['normal', 'nightmare'] as Difficulty[]).map((id) => (
                        <button
                          key={id}
                          onClick={() => onSelectDifficulty(id)}
                          className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.14em] transition cursor-pointer ${
                            difficulty === id
                              ? 'border-red-600 bg-red-950/60 text-red-100'
                              : 'border-zinc-800 bg-black/50 text-zinc-500 hover:text-zinc-200'
                          }`}
                        >
                          {DIFFICULTY_CONFIGS[id].label}
                        </button>
                      ))}
                      <span className="ml-1 font-mono-doc text-[9.5px] text-zinc-500">{cfg.subtitle}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {FLOOR_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => onSelectFloor(opt.id)}
                          className={`font-mono-doc border px-2 py-1 text-[9.5px] tracking-[0.1em] transition cursor-pointer ${
                            floorId === opt.id
                              ? 'border-red-600 bg-red-950/55 text-[#f3eee2]'
                              : 'border-zinc-800 bg-black/50 text-zinc-500 hover:text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {netError && (
                  <div className="font-mono-doc text-[11px] text-red-400">{netError}</div>
                )}

                {/* Start / Leave Actions */}
                <div className="flex items-center gap-2.5 pt-1">
                  {netRole === 'host' ? (
                    <button
                      onClick={onStart}
                      className="flex-1 inline-flex items-center justify-center gap-2 border border-red-600 bg-red-800/90 py-2.5 font-typewriter text-xs tracking-[0.22em] text-[#f5f1e6] shadow-[0_0_24px_rgba(185,28,28,0.4)] hover:bg-red-700 transition cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      MULAI CO-OP ({netPeerCount + 1} PEMAIN)
                    </button>
                  ) : (
                    <div className="flex-1 border border-zinc-800 bg-zinc-950/80 py-2.5 text-center font-typewriter text-[11px] tracking-[0.14em] text-zinc-400">
                      MENUNGGU HOST MEMULAI...
                    </div>
                  )}
                  <button
                    onClick={onLeaveRoom}
                    className="border border-zinc-700 bg-black/70 px-3.5 py-2.5 font-mono-doc text-[10px] tracking-[0.16em] text-zinc-400 hover:border-red-600 hover:text-red-300 transition cursor-pointer"
                  >
                    KELUAR
                  </button>
                </div>
              </div>
            )}

            {netRole === 'offline' && (
              <button
                onClick={() => setScreen('main')}
                className="inline-flex items-center gap-1.5 font-horror text-2xl tracking-[0.12em] text-zinc-400 hover:text-red-500 transition cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                KEMBALI
              </button>
            )}
          </div>
        )}

        {/* ========== SCREEN 4: SETTINGS & DEV TOOLS ========== */}
        {screen === 'settings' && (
          <div className="mt-6 space-y-4">
            <div className="space-y-4 border border-zinc-800/85 bg-black/70 p-4 backdrop-blur-sm">
              {/* Graphics */}
              <div className="space-y-1.5">
                <div className="font-typewriter text-[10px] tracking-[0.24em] text-zinc-400 uppercase">
                  KUALITAS GRAFIS
                </div>
                <div className="flex gap-2">
                  {GRAPHICS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => onSelectGraphics(opt.id)}
                      className={`font-mono-doc border px-3 py-1.5 text-[10.5px] tracking-[0.14em] transition cursor-pointer ${
                        graphicsQuality === opt.id
                          ? 'border-red-600 bg-red-950/60 text-[#f3eee2]'
                          : 'border-zinc-800 bg-black/50 text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Keybinds */}
              <div className="space-y-1.5 border-t border-zinc-800/80 pt-3">
                <div className="font-typewriter text-[10px] tracking-[0.24em] text-zinc-400 uppercase">
                  KONTROL
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono-doc text-[10.5px] text-zinc-400">
                  <span><strong className="text-zinc-200">WASD</strong> Jalan</span>
                  <span><strong className="text-zinc-200">SHIFT</strong> Lari</span>
                  <span><strong className="text-zinc-200">C</strong> Jongkok</span>
                  <span><strong className="text-zinc-200">F</strong> Senter</span>
                  <span><strong className="text-zinc-200">E</strong> Interaksi</span>
                  <span><strong className="text-zinc-200">G</strong> Lempar Botol</span>
                  <span><strong className="text-zinc-200">SPASI</strong> Tahan Napas</span>
                  <span><strong className="text-zinc-200">TAB</strong> Denah</span>
                </div>
              </div>

              {/* DEV Toggles — automatically hidden in production / main / APK builds */}
              {isDevMode && (
                <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                  <div className="font-typewriter text-[10px] tracking-[0.24em] text-zinc-500 uppercase">
                    MODE PENGEMBANG (DEV)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={onToggleDevEnemy}
                      className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.12em] transition cursor-pointer ${
                        devDisableEnemy
                          ? 'border-red-500 bg-red-950/70 text-red-100'
                          : 'border-zinc-800 bg-black/45 text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      MUSUH: {devDisableEnemy ? 'MATI [F2]' : 'AKTIF'}
                    </button>
                    <button
                      onClick={onToggleDevFreezeEnemy}
                      className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.12em] transition cursor-pointer ${
                        devFreezeEnemy
                          ? 'border-amber-500 bg-amber-950/70 text-amber-100'
                          : 'border-zinc-800 bg-black/45 text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      HANTU DIAM: {devFreezeEnemy ? 'ON [F6]' : 'OFF'}
                    </button>
                    <button
                      onClick={onToggleDevFullbright}
                      className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.12em] transition cursor-pointer ${
                        devFullbright
                          ? 'border-yellow-500 bg-yellow-950/70 text-yellow-100'
                          : 'border-zinc-800 bg-black/45 text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      TERANG MAX: {devFullbright ? 'ON [F3]' : 'OFF'}
                    </button>
                    <button
                      onClick={onToggleDevUnlimitedStamina}
                      className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.12em] transition cursor-pointer ${
                        devUnlimitedStamina
                          ? 'border-cyan-500 bg-cyan-950/70 text-cyan-100'
                          : 'border-zinc-800 bg-black/45 text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      LARI UNLIMITED: {devUnlimitedStamina ? 'ON [F5]' : 'OFF'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setScreen('main')}
              className="inline-flex items-center gap-1.5 font-horror text-2xl tracking-[0.12em] text-zinc-400 hover:text-red-500 transition cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              KEMBALI
            </button>
          </div>
        )}
      </div>

      {/* Minimal Bottom Footer (BEHOLD style) */}
      <div className="relative flex items-center justify-between font-mono-doc text-[10px] tracking-[0.14em] text-zinc-600">
        <span>v1.0 • WebGL 3D</span>
        <span>THE QUINTILUM • ARCHIVE 1987</span>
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
  onToggleDevEnemy: () => void;
  onToggleDevFreezeEnemy: () => void;
  onToggleDevFullbright: () => void;
  onToggleDevUnlimitedStamina: () => void;
  onToggleDevGasValve?: () => void;
  onDevUnlockAll: () => void;
}

export const PauseOverlay: React.FC<PauseProps> = ({
  hud,
  onResume,
  onRestart,
  onTitle,
  onToggleMute,
  onSelectGraphics,
  onToggleDevEnemy,
  onToggleDevFreezeEnemy,
  onToggleDevFullbright,
  onToggleDevUnlimitedStamina,
  onToggleDevGasValve,
  onDevUnlockAll,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 backdrop-blur-xs p-4 pointer-events-auto">
      <div className="w-full max-w-md border border-zinc-700/70 bg-[#0a0f11]/95 p-6 sm:p-7 shadow-[0_20px_70px_rgba(0,0,0,0.95)]">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <div className="font-mono-doc text-[10px] tracking-[0.25em] text-zinc-500">
              {DIFFICULTY_CONFIGS[hud.difficulty].label} • {formatTime(hud.stats.elapsedSeconds)}
            </div>
            <h2 className="font-display text-3xl tracking-[0.16em] text-zinc-100">
              DIJEDA
            </h2>
          </div>
          <button
            onClick={onToggleMute}
            className="border border-zinc-700 px-2.5 py-2 text-zinc-300 hover:border-zinc-400 hover:text-white transition cursor-pointer"
          >
            {hud.muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>

        {/* Action buttons */}
        <div className="mt-5 space-y-2.5">
          <button
            onClick={onResume}
            className="w-full bg-zinc-100 py-2.5 font-display text-lg tracking-[0.18em] text-zinc-950 hover:bg-emerald-400 transition cursor-pointer"
          >
            LANJUTKAN
          </button>
          <button
            onClick={onRestart}
            className="w-full border border-zinc-700 bg-black/40 py-2.5 font-display text-base tracking-[0.16em] text-zinc-200 hover:border-zinc-400 hover:text-white transition cursor-pointer"
          >
            ULANGI (ACAK ITEM BARU)
          </button>
          <button
            onClick={onTitle}
            className="w-full border border-zinc-800 py-2 font-mono-doc text-xs tracking-[0.14em] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200 transition cursor-pointer"
          >
            KEMBALI KE MENU UTAMA
          </button>
        </div>

        {/* Graphics Quality Switcher */}
        <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3.5">
          <span className="font-mono-doc text-[10px] tracking-[0.2em] text-zinc-500 uppercase">
            Kualitas Grafis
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

        {/* DEV Mode Controls — automatically hidden in production / main / APK builds */}
        {import.meta.env.DEV && (
          <div className="mt-3.5 border-t border-zinc-800 pt-3.5">
            <div className="mb-2 font-mono-doc text-[10px] tracking-[0.2em] text-fuchsia-400/85 uppercase">
              Mode Dev (Shortcut: F2 / F3 / F4 / F5 / F6)
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={onToggleDevEnemy}
                className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.1em] transition cursor-pointer ${
                  hud.devDisableEnemy
                    ? 'border-fuchsia-400 bg-fuchsia-950/70 text-fuchsia-100'
                    : 'border-zinc-800 bg-black/40 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >
                MUSUH: {hud.devDisableEnemy ? 'MATI' : 'AKTIF'}
              </button>
              <button
                onClick={onToggleDevFreezeEnemy}
                className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.1em] transition cursor-pointer ${
                  hud.devFreezeEnemy
                    ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                    : 'border-zinc-800 bg-black/40 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >
                HANTU PREVIEW: {hud.devFreezeEnemy ? 'DIAM [F6]' : 'OFF'}
              </button>
              <button
                onClick={onToggleDevFullbright}
                className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.1em] transition cursor-pointer ${
                  hud.devFullbright
                    ? 'border-yellow-400 bg-yellow-950/70 text-yellow-100'
                    : 'border-zinc-800 bg-black/40 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >
                TERANG MAX: {hud.devFullbright ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={onToggleDevUnlimitedStamina}
                className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.1em] transition cursor-pointer ${
                  hud.devUnlimitedStamina
                    ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                    : 'border-zinc-800 bg-black/40 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >
                LARI UNLIMITED: {hud.devUnlimitedStamina ? 'ON' : 'OFF'}
              </button>
              {onToggleDevGasValve && (
                <button
                  onClick={onToggleDevGasValve}
                  className={`font-mono-doc border px-2.5 py-1 text-[10px] tracking-[0.1em] transition cursor-pointer ${
                    hud.gasValveClosed
                      ? 'border-lime-400 bg-lime-950/70 text-lime-100'
                      : 'border-zinc-800 bg-black/40 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  KATUP GAS L3: {hud.gasValveClosed ? 'TERTUTUP' : 'BOCOR'}
                </button>
              )}
              <button
                onClick={onDevUnlockAll}
                className="font-mono-doc border border-emerald-700/70 bg-emerald-950/40 px-2.5 py-1 text-[10px] tracking-[0.1em] text-emerald-200 hover:border-emerald-400 hover:text-white transition cursor-pointer"
              >
                BUKA SEMUA PINTU & TANGGA
              </button>
            </div>
          </div>
        )}

        {/* Crisp tactical control list */}
        <div className="mt-6 border-t border-zinc-800 pt-4">
          <div className="mb-2.5 font-mono-doc text-[10px] tracking-[0.22em] text-zinc-500 uppercase">
            Kontrol & Mekanik
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono-doc text-[11px] text-zinc-300">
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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/84 backdrop-blur-sm p-4 pointer-events-auto">
      <div
        className={`w-full max-w-lg border p-7 sm:p-8 shadow-[0_25px_90px_rgba(0,0,0,0.96)] ${
          won
            ? 'border-emerald-500/50 bg-[#081210]/95'
            : 'border-red-700/60 bg-[#120708]/95'
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <div
              className={`inline-flex items-center gap-1.5 font-mono-doc text-[10.5px] tracking-[0.26em] uppercase ${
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
            <h2 className="font-display mt-1 text-4xl sm:text-5xl font-bold tracking-[0.14em] text-zinc-100">
              {won ? 'KAU SELAMAT' : 'TERTANGKAP'}
            </h2>
            <p className="mt-1.5 font-mono-doc text-xs text-zinc-400">
              {won
                ? `Berhasil lolos dari Bangsal 09 (${DIFFICULTY_CONFIGS[hud.difficulty].label}).`
                : st.causeOfDeath}
            </p>
          </div>

          {won && (
            <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center border-2 border-emerald-400/80 bg-emerald-950/60">
              <span className="font-mono-doc text-[9px] tracking-widest text-emerald-300">
                NILAI
              </span>
              <span className="font-display text-3xl font-bold leading-none text-emerald-200">
                {st.rating}
              </span>
            </div>
          )}
        </div>

        {/* Run statistics */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 font-mono-doc">
          <StatBox label="WAKTU" value={formatTime(st.elapsedSeconds)} />
          <StatBox label="SEKERING" value={`${st.fusesInstalled}/${hud.fusesTotal}`} />
          <StatBox label="ARSIP" value={`${st.notesFound}/${st.totalNotes}`} />
          <StatBox label="TERDETEKSI" value={`${st.timesSpotted}×`} />
          <StatBox label="SEMBUNYI" value={`${st.timesHid}×`} />
          <StatBox label="BOTOL" value={`${st.bottlesThrown}×`} />
        </div>

        {!won && (
          <div className="mt-4 border-l-2 border-amber-500/70 bg-black/35 px-3 py-2 font-mono-doc text-[11px] text-zinc-300">
            Tips: Matikan senter <strong className="text-amber-300">[F]</strong> saat mendekat, tutup pintu untuk memperlambat kejaran, atau lempar botol kaca <strong className="text-amber-300">[G]</strong> untuk mengecoh Entitas 09.
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            onClick={onRestart}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-3 font-display text-lg tracking-[0.18em] transition cursor-pointer ${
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
            className="border border-zinc-700 px-5 py-3 font-mono-doc text-xs tracking-[0.15em] text-zinc-300 hover:border-zinc-400 hover:text-white transition cursor-pointer"
          >
            MENU UTAMA
          </button>
        </div>
      </div>
    </div>
  );
};

const StatBox: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="border border-zinc-800/90 bg-black/40 px-3 py-2.5 text-center">
    <div className="text-[9.5px] tracking-[0.16em] text-zinc-500">{label}</div>
    <div className="mt-0.5 text-base font-semibold text-zinc-100">{value}</div>
  </div>
);
