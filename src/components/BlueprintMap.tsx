import React from 'react';
import { ACTIVE_FLOOR, MAP_HEIGHT, MAP_WIDTH, RAW_MAP, ROOM_ZONES } from '../game/map';
import { HudSnapshot } from '../game/types';

interface Props {
  hud: HudSnapshot;
  onClose: () => void;
}

export const BlueprintMap: React.FC<Props> = ({ hud, onClose }) => {
  const cell = Math.max(11, Math.min(18, Math.floor(Math.min(560 / MAP_WIDTH, 320 / MAP_HEIGHT))));
  const svgW = MAP_WIDTH * cell;
  const svgH = MAP_HEIGHT * cell;

  // Yaw 0 faces North (-Z = up on map). Positive yaw turns left (counter-clockwise).
  const arrowDeg = (-hud.playerYaw * 180) / Math.PI;
  const interference = hud.emfLevel >= 4;

  const doorLookup = new Map(hud.doorStates.map((d) => [`${d.x},${d.z}`, d]));

  const isStruct = (gx: number, gz: number): boolean => {
    if (gx < 0 || gx >= MAP_WIDTH || gz < 0 || gz >= MAP_HEIGHT) return false;
    const ch = RAW_MAP[gz]?.[gx];
    return ch === '#' || ch === 'G' || ch === 'D' || ch === 'L' || ch === 'E';
  };

  const touchesWalkable = (gx: number, gz: number): boolean => {
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const ch = RAW_MAP[gz + dz]?.[gx + dx];
        if (ch && ch !== '#' && ch !== 'G') return true;
      }
    }
    return false;
  };

  // Precompute slim architectural wall lines & glass lines (NO tile grid boxes!)
  const wallLines: { x1: number; y1: number; x2: number; y2: number; seen: boolean }[] = [];
  const glassLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const floorAreas: { x: number; y: number; seen: boolean; isExit: boolean }[] = [];

  for (let z = 0; z < MAP_HEIGHT; z++) {
    const row = RAW_MAP[z];
    for (let x = 0; x < MAP_WIDTH; x++) {
      const ch = row[x];
      const seen = hud.discoveredTiles[z]?.[x] ?? false;
      const cx = x * cell + cell / 2;
      const cy = z * cell + cell / 2;

      if (ch !== '#' && ch !== 'G') {
        // Keep the secret north passage (z <= 2 on floor3) hidden until discovered!
        if (hud.floorId === 'floor3' && z <= 2 && !seen) continue;
        floorAreas.push({ x: x * cell, y: z * cell, seen, isExit: ch === 'E' });
      } else if (ch === '#' && touchesWalkable(x, z)) {
        if (hud.floorId === 'floor3' && z <= 1 && !seen) continue;
        // Fill subtle floor beneath slim partition wall so rooms connect seamlessly
        floorAreas.push({ x: x * cell, y: z * cell, seen, isExit: false });
        const n = isStruct(x, z - 1);
        const s = isStruct(x, z + 1);
        const w = isStruct(x - 1, z);
        const e = isStruct(x + 1, z);
        if (n) wallLines.push({ x1: cx, y1: cy, x2: cx, y2: cy - cell / 2, seen });
        if (s) wallLines.push({ x1: cx, y1: cy, x2: cx, y2: cy + cell / 2, seen });
        if (w) wallLines.push({ x1: cx, y1: cy, x2: cx - cell / 2, y2: cy, seen });
        if (e) wallLines.push({ x1: cx, y1: cy, x2: cx + cell / 2, y2: cy, seen });
        if (!n && !s && !w && !e) {
          wallLines.push({ x1: cx - 2, y1: cy, x2: cx + 2, y2: cy, seen });
        }
      } else if (ch === 'G') {
        floorAreas.push({ x: x * cell, y: z * cell, seen: true, isExit: false });
        const n = isStruct(x, z - 1);
        const s = isStruct(x, z + 1);
        const w = isStruct(x - 1, z);
        const e = isStruct(x + 1, z);
        if (n) glassLines.push({ x1: cx, y1: cy, x2: cx, y2: cy - cell / 2 });
        if (s) glassLines.push({ x1: cx, y1: cy, x2: cx, y2: cy + cell / 2 });
        if (w) glassLines.push({ x1: cx, y1: cy, x2: cx - cell / 2, y2: cy });
        if (e) glassLines.push({ x1: cx, y1: cy, x2: cx + cell / 2, y2: cy });
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 backdrop-blur-[3px] pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="relative max-w-[95vw] border border-cyan-500/35 bg-[#09131a]/96 p-4 sm:p-5 shadow-[0_0_80px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Architectural CAD Header */}
        <div className="mb-3 flex items-center justify-between gap-6 border-b border-cyan-500/25 pb-2">
          <div>
            <div className="font-mono-doc text-[10px] tracking-[0.26em] text-cyan-300/80 uppercase">
              TACTICAL BLUEPRINT • {hud.floorSubtitle || ACTIVE_FLOOR.subtitle}
            </div>
            <h2 className="font-display text-lg sm:text-xl tracking-[0.14em] text-slate-100">
              {hud.floorTitle || ACTIVE_FLOOR.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="font-mono-doc border border-cyan-500/40 bg-cyan-950/30 px-2.5 py-1 text-[11px] text-cyan-200 hover:border-cyan-300 hover:text-white transition cursor-pointer"
          >
            <span className="hidden [@media(pointer:fine)]:inline">[TAB] </span>TUTUP
          </button>
        </div>

        {/* Tactical Architectural SVG Blueprint (No Grid Boxes!) */}
        <div className="relative overflow-hidden border border-cyan-500/30 bg-[#060f16] p-2">
          <svg
            width={svgW}
            height={svgH}
            viewBox={`0 0 ${svgW} ${svgH}`}
            className={`block max-h-[62vh] max-w-[85vw] h-auto w-auto ${
              interference ? 'animate-tube-flicker' : ''
            }`}
          >
            <defs>
              <pattern id="cadSubGrid" width={cell * 2} height={cell * 2} patternUnits="userSpaceOnUse">
                <path
                  d={`M ${cell * 2} 0 L 0 0 0 ${cell * 2}`}
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.06)"
                  strokeWidth="0.6"
                />
              </pattern>
            </defs>

            {/* Subtle blueprint background sheet */}
            <rect x={0} y={0} width={svgW} height={svgH} fill="#07121b" />
            <rect x={0} y={0} width={svgW} height={svgH} fill="url(#cadSubGrid)" />

            {/* Seamless interior floor fill (ZERO tile strokes!) */}
            {floorAreas.map((f, i) => (
              <rect
                key={i}
                x={f.x - 0.35}
                y={f.y - 0.35}
                width={cell + 0.7}
                height={cell + 0.7}
                fill={
                  f.isExit
                    ? hud.exitOpen
                      ? 'rgba(34, 197, 94, 0.55)'
                      : 'rgba(185, 28, 28, 0.5)'
                    : f.seen
                    ? '#122736'
                    : '#0b1a25'
                }
              />
            ))}

            {/* Stairwell tread lines for stairs rooms */}
            {ROOM_ZONES.filter((r) => r.id.includes('stairs')).map((r) => {
              const rx = r.minX * cell;
              const ry = r.minZ * cell;
              const rw = (r.maxX - r.minX + 1) * cell;
              const rh = (r.maxZ - r.minZ + 1) * cell;
              const steps = 6;
              return (
                <g key={`st_${r.id}`} opacity={0.5}>
                  {Array.from({ length: steps }).map((_, si) => (
                    <line
                      key={si}
                      x1={rx + ((si + 1) / (steps + 1)) * rw}
                      y1={ry + 2}
                      x2={rx + ((si + 1) / (steps + 1)) * rw}
                      y2={ry + rh - 2}
                      stroke="#7dd3fc"
                      strokeWidth={0.9}
                    />
                  ))}
                </g>
              );
            })}

            {/* Slim Architectural Walls */}
            <g strokeLinecap="square">
              {wallLines.map((wl, i) => (
                <line
                  key={i}
                  x1={wl.x1}
                  y1={wl.y1}
                  x2={wl.x2}
                  y2={wl.y2}
                  stroke={wl.seen ? '#7ca8bf' : '#355366'}
                  strokeWidth={2.4}
                />
              ))}
            </g>

            {/* Glowing Cyan Double-Line Glass Partitions ('G' — Line of Sight) */}
            <g strokeLinecap="round">
              {glassLines.map((gl, i) => (
                <g key={i}>
                  <line
                    x1={gl.x1}
                    y1={gl.y1}
                    x2={gl.x2}
                    y2={gl.y2}
                    stroke="#22d3ee"
                    strokeWidth={3.6}
                    opacity={0.35}
                  />
                  <line
                    x1={gl.x1}
                    y1={gl.y1}
                    x2={gl.x2}
                    y2={gl.y2}
                    stroke="#67e8f9"
                    strokeWidth={1.5}
                  />
                </g>
              ))}
            </g>

            {/* Architectural Doors with Swing Arcs */}
            {Array.from(doorLookup.values()).map((d) => {
              const cx = d.x * cell + cell / 2;
              const cy = d.z * cell + cell / 2;
              const horiz = isStruct(d.x - 1, d.z) && isStruct(d.x + 1, d.z);
              const color = !d.unlocked ? '#ef4444' : d.open ? '#34d399' : '#cbd5e1';
              const r = cell * 0.44;
              return (
                <g key={`door_${d.x}_${d.z}`}>
                  {horiz ? (
                    <>
                      <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke={color} strokeWidth={2.1} />
                      <path
                        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx} ${cy - r}`}
                        fill="none"
                        stroke={color}
                        strokeWidth={0.9}
                        strokeDasharray="2 1.5"
                        opacity={0.75}
                      />
                    </>
                  ) : (
                    <>
                      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke={color} strokeWidth={2.1} />
                      <path
                        d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                        fill="none"
                        stroke={color}
                        strokeWidth={0.9}
                        strokeDasharray="2 1.5"
                        opacity={0.75}
                      />
                    </>
                  )}
                </g>
              );
            })}

            {/* Hiding Lockers */}
            {hud.lockerPositions.map((lk, i) => {
              const seen = hud.discoveredTiles[lk.z]?.[lk.x] ?? false;
              if (!seen) return null;
              return (
                <rect
                  key={i}
                  x={lk.x * cell + cell * 0.28}
                  y={lk.z * cell + cell * 0.28}
                  width={cell * 0.44}
                  height={cell * 0.44}
                  fill="rgba(56, 189, 248, 0.16)"
                  stroke="#38bdf8"
                  strokeWidth={1.3}
                />
              );
            })}

            {/* Fuse Box Panel marker (Basement only) */}
            {ACTIVE_FLOOR.hasExitGate && (
              <g
                transform={`translate(${hud.fuseBoxGrid.x * cell + cell / 2}, ${
                  hud.fuseBoxGrid.z * cell + cell / 2
                })`}
              >
                <circle
                  r={5.2}
                  fill={hud.fusesInstalled >= hud.fusesTotal ? '#22c55e' : '#f59e0b'}
                  stroke="#050809"
                  strokeWidth={1.2}
                />
                <text
                  y={2.4}
                  textAnchor="middle"
                  fontSize={7}
                  fontWeight="bold"
                  fill="#040607"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  S
                </text>
              </g>
            )}

            {/* Modular Puzzle Panel markers */}
            {(hud.puzzleMarkers ?? []).map((pm) => (
              <g
                key={pm.id}
                transform={`translate(${pm.x * cell + cell / 2}, ${pm.z * cell + cell / 2})`}
              >
                <circle
                  r={4.8}
                  fill={pm.solved ? '#22c55e' : '#fb923c'}
                  stroke="#050809"
                  strokeWidth={1.1}
                />
                <text
                  y={2.2}
                  textAnchor="middle"
                  fontSize={6.5}
                  fontWeight="bold"
                  fill="#040607"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  P
                </text>
              </g>
            ))}

            {/* Service Lift / Dumbwaiter marker */}
            {hud.serviceLiftGrid && (
              <g
                transform={`translate(${hud.serviceLiftGrid.x * cell + cell / 2}, ${
                  hud.serviceLiftGrid.z * cell + cell / 2
                })`}
              >
                <rect
                  x={-cell * 0.42}
                  y={-cell * 0.42}
                  width={cell * 0.84}
                  height={cell * 0.84}
                  fill={
                    hud.dumbwaiterCargo !== 'empty'
                      ? hud.floorId === 'floor1'
                        ? 'rgba(34, 197, 94, 0.42)'
                        : 'rgba(239, 68, 68, 0.35)'
                      : 'rgba(192, 132, 252, 0.28)'
                  }
                  stroke={
                    hud.dumbwaiterCargo !== 'empty'
                      ? hud.floorId === 'floor1'
                        ? '#4ade80'
                        : '#f87171'
                      : '#c084fc'
                  }
                  strokeWidth={1.5}
                />
                <text
                  y={2.1}
                  textAnchor="middle"
                  fontSize={5.2}
                  fontWeight="bold"
                  fill="#f3e8ff"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  LIFT
                </text>
              </g>
            )}

            {/* Toxic Gas Leak marker (shown once hidden passage is discovered) */}
            {hud.gasLeakGrid &&
              (hud.discoveredTiles[hud.gasLeakGrid.z]?.[hud.gasLeakGrid.x] ||
                hud.serverRackMoved) && (
                <g
                  transform={`translate(${hud.gasLeakGrid.x * cell + cell / 2}, ${
                    hud.gasLeakGrid.z * cell + cell / 2
                  })`}
                >
                  <circle
                    r={5.2}
                    fill={hud.gasValveClosed ? 'rgba(34,197,94,0.35)' : 'rgba(132,204,22,0.55)'}
                    stroke={hud.gasValveClosed ? '#4ade80' : '#a3e635'}
                    strokeWidth={1.3}
                  />
                  <text
                    y={2.2}
                    textAnchor="middle"
                    fontSize={5.4}
                    fontWeight="bold"
                    fill="#ecfccb"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {hud.gasValveClosed ? 'OK' : 'GAS'}
                  </text>
                </g>
              )}

            {/* Room labels */}
            {ROOM_ZONES.map((r) => {
              if (r.id === 'secret_passage' && !hud.serverRackMoved) return null;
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
                  letterSpacing={0.6}
                  fill={
                    r.isLocked
                      ? '#fca5a5'
                      : r.id === 'main_chamber'
                      ? '#67e8f9'
                      : '#bae6fd'
                  }
                  opacity={0.85}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {r.shortName}
                </text>
              );
            })}

            {/* Exit label */}
            <text
              x={hud.exitGrid.x * cell + cell / 2}
              y={hud.exitGrid.z * cell + cell * 0.72}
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
              <circle r={7} fill="rgba(52,211,153,0.22)" />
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

        {/* Tactical Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono-doc text-[10px] text-slate-400">
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-1 w-3.5 bg-cyan-300" />
              Dinding Kaca (LOS)
            </span>
            {ACTIVE_FLOOR.hasExitGate && (
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
                Sekering (S)
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-orange-400" />
              Puzzle (P)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 border border-sky-400" />
              Loker
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-red-500" />
              Pintu Terkunci
            </span>
          </div>
          <span className="text-slate-500">
            Lokasi: <strong className="text-slate-200">{hud.currentRoomName}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
