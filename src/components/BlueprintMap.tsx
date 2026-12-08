import React from 'react';
import { ACTIVE_FLOOR, MAP_HEIGHT, MAP_WIDTH, RAW_MAP, ROOM_ZONES } from '../game/map';
import { HudSnapshot } from '../game/types';

interface Props {
  hud: HudSnapshot;
  onClose: () => void;
}

export const BlueprintMap: React.FC<Props> = ({ hud, onClose }) => {
  const cell = MAP_WIDTH > 26 ? 15 : 17;
  const svgW = MAP_WIDTH * cell;
  const svgH = MAP_HEIGHT * cell;

  // Yaw 0 faces North (-Z = up on map). Positive yaw turns left (counter-clockwise).
  const arrowDeg = (-hud.playerYaw * 180) / Math.PI;
  const interference = hud.emfLevel >= 4;

  const doorLookup = new Map(hud.doorStates.map((d) => [`${d.x},${d.z}`, d]));

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-[2px] safe-pad-all pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="relative max-w-[94vw] max-h-[94dvh] touch-scroll-y border border-[#5f6f6a]/50 bg-[#0d1517]/95 p-4 sm:p-5 [@media(max-height:520px)]:p-3 shadow-[0_0_70px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle gridline header */}
        <div className="mb-2.5 [@media(max-height:520px)]:mb-1.5 flex items-center justify-between gap-4 border-b border-[#4c605a]/40 pb-2 [@media(max-height:520px)]:pb-1.5">
          <div className="min-w-0">
            <div className="font-mono-doc text-[9px] sm:text-[10px] tracking-[0.22em] text-cyan-300/70 uppercase truncate">
              {hud.floorSubtitle || ACTIVE_FLOOR.subtitle}
            </div>
            <h2 className="font-display text-base sm:text-xl [@media(max-height:520px)]:text-base tracking-[0.14em] text-[#d9e0d8] truncate">
              DENAH — {hud.floorTitle || ACTIVE_FLOOR.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 font-mono-doc border border-zinc-600/60 px-3 py-1.5 text-[11px] text-zinc-300 hover:border-zinc-300 hover:text-white active:scale-95 transition cursor-pointer"
          >
            <span className="hidden [@media(pointer:fine)]:inline">[TAB] </span>TUTUP
          </button>
        </div>

        {/* SVG Architectural Blueprint */}
        <div className="relative overflow-hidden border border-[#3a4b47]/70 bg-[#070d0f] p-1.5 sm:p-2 flex justify-center">
          <svg
            width={svgW}
            height={svgH}
            viewBox={`0 0 ${svgW} ${svgH}`}
            className={`block max-h-[60dvh] [@media(max-height:520px)]:max-h-[56dvh] max-w-[82vw] h-auto w-auto ${
              interference ? 'animate-tube-flicker' : ''
            }`}
          >
            {/* Tiles */}
            {RAW_MAP.map((row, z) =>
              row.split('').map((ch, x) => {
                const seen = hud.discoveredTiles[z]?.[x] ?? false;
                const isWall = ch === '#';
                const isExit = ch === 'E';
                const door = doorLookup.get(`${x},${z}`);

                let fill = '#0b1417';
                if (isWall) {
                  fill = seen ? '#27383a' : '#131d20';
                } else if (isExit) {
                  fill = hud.exitOpen ? '#22c55e' : '#991b1b';
                } else {
                  fill = seen ? '#182b2d' : '#0d171a';
                }

                return (
                  <g key={`${x}_${z}`}>
                    <rect
                      x={x * cell}
                      y={z * cell}
                      width={cell}
                      height={cell}
                      fill={fill}
                      stroke={isWall ? '#091012' : seen ? '#223b3e' : '#111e21'}
                      strokeWidth={0.5}
                    />
                    {door && (
                      <rect
                        x={x * cell + 3}
                        y={z * cell + 3}
                        width={cell - 6}
                        height={cell - 6}
                        rx={1}
                        fill={
                          !door.unlocked
                            ? '#dc2626'
                            : door.open
                            ? '#34d399'
                            : '#94a3b8'
                        }
                        opacity={seen || !door.unlocked ? 0.92 : 0.35}
                      />
                    )}
                  </g>
                );
              })
            )}

            {/* Hiding Lockers (shown once tile is discovered) */}
            {hud.lockerPositions.map((lk, i) => {
              const seen = hud.discoveredTiles[lk.z]?.[lk.x] ?? false;
              if (!seen) return null;
              return (
                <rect
                  key={i}
                  x={lk.x * cell + 4.5}
                  y={lk.z * cell + 4.5}
                  width={cell - 9}
                  height={cell - 9}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={1.6}
                />
              );
            })}

            {/* Fuse Box Panel marker */}
            <g
              transform={`translate(${hud.fuseBoxGrid.x * cell + cell / 2}, ${
                hud.fuseBoxGrid.z * cell + cell / 2
              })`}
            >
              <circle
                r={5.5}
                fill={hud.fusesInstalled >= hud.fusesTotal ? '#22c55e' : '#f59e0b'}
                stroke="#050809"
                strokeWidth={1.2}
              />
              <text
                y={2.5}
                textAnchor="middle"
                fontSize={7.5}
                fontWeight="bold"
                fill="#040607"
                fontFamily="IBM Plex Mono, monospace"
              >
                S
              </text>
            </g>

            {/* Room labels */}
            {ROOM_ZONES.map((r) => {
              const cx = ((r.minX + r.maxX + 1) / 2) * cell;
              const cy = ((r.minZ + r.maxZ + 1) / 2) * cell;
              return (
                <text
                  key={r.id}
                  x={cx}
                  y={cy + 2.5}
                  textAnchor="middle"
                  fontSize={r.id === 'main_chamber' ? 7.6 : 5.8}
                  fontWeight={600}
                  letterSpacing={0.5}
                  fill={
                    r.isLocked
                      ? '#fca5a5'
                      : r.id === 'main_chamber'
                      ? '#67e8f9'
                      : '#9fb8b4'
                  }
                  opacity={0.78}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {r.shortName}
                </text>
              );
            })}

            {/* Exit label */}
            <text
              x={hud.exitGrid.x * cell + cell / 2}
              y={hud.exitGrid.z * cell + 11.5}
              textAnchor="middle"
              fontSize={5.8}
              fontWeight="bold"
              fill="#ffffff"
              fontFamily="IBM Plex Mono, monospace"
            >
              OUT
            </text>

            {/* Player Directional Arrow */}
            <g
              transform={`translate(${hud.playerGridX * cell + cell / 2}, ${
                hud.playerGridZ * cell + cell / 2
              }) rotate(${arrowDeg})`}
            >
              <circle r={7} fill="rgba(52,211,153,0.18)" />
              <polygon
                points="0,-6.5 4.8,5 0,2.6 -4.8,5"
                fill="#ecfdf5"
                stroke="#059669"
                strokeWidth={1}
              />
            </g>
          </svg>

          {interference && (
            <div className="pointer-events-none absolute inset-0 border-2 border-red-500/50 bg-red-950/15 flex items-end justify-center pb-2">
              <span className="font-mono-doc text-[10px] tracking-[0.22em] text-red-400 bg-black/75 px-2 py-0.5">
                GANGGUAN EMF — SESUATU SANGAT DEKAT
              </span>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="mt-2.5 [@media(max-height:520px)]:mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono-doc text-[9px] sm:text-[10px] text-zinc-400">
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
              Panel Sekering
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 border border-sky-400" />
              Loker Sembunyi
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-red-600" />
              Pintu Terkunci
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-emerald-400" />
              Pintu Terbuka
            </span>
          </div>
          <span className="text-zinc-500">
            Lokasi: <strong className="text-zinc-200">{hud.currentRoomName}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
