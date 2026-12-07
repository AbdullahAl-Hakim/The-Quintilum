import { Difficulty, FloorId, GridPoint, LoreNote, RoomZone } from './types';

export type Cardinal = 'N' | 'S' | 'E' | 'W';

export interface LockerDef {
  id: string;
  x: number;
  z: number;
  facing: Cardinal;
  roomId: string;
}

export interface SignDef {
  gx: number;
  gz: number;
  facing: Cardinal;
  title: string;
  subtitle?: string;
  style: 'clinical' | 'warning' | 'exit' | 'graffiti';
  height?: number;
}

export interface PropDef {
  kind:
    | 'bed'
    | 'desk'
    | 'cabinet'
    | 'cart'
    | 'operating_table'
    | 'morgue_rack'
    | 'generator'
    | 'crt_desk'
    | 'bench'
    | 'wheelchair'
    | 'cryo_tank'
    | 'server_rack'
    | 'chem_shelf'
    | 'decon_arch'
    | 'stair_down'
    | 'stair_up'
    | 'leaking_pipe'
    | 'water_puddle'
    | 'glb_file_cabinet'
    | 'glb_bookcase'
    | 'glb_desk'
    | 'glb_desk_corner'
    | 'iv_stand'
    | 'bp_monitor'
    | 'oxygen_trolley'
    | 'overbed_table'
    | 'ward_locker'
    | 'privacy_screen'
    | 'debris_pile';
  gx: number;
  gz: number;
  offsetX?: number;
  offsetZ?: number;
  rotY: number;
  collides?: boolean;
  radius?: number;
}

export interface LampSpec {
  gx: number;
  gz: number;
  color: number;
  intensity: number;
  hasLight: boolean;
  broken?: boolean;
  alarmRed?: boolean;
}

export interface FloorConfig {
  id: FloorId;
  floorNumber: number;
  theme: 'clinical' | 'basement';
  title: string;
  subtitle: string;
  nextFloorId: FloorId | null;
  prevFloorId: FloorId | null;
  keyLabel: string;
  lockedRoomLabel: string;
  exitLabel: string;
  hasExitGate: boolean;
  width: number;
  height: number;
  rawMap: string[];
  fuseBoxGrid: GridPoint;
  fuseBoxFacing: Cardinal;
  exitGrid: GridPoint;
  exitFacing: Cardinal;
  stairUpGrid: GridPoint | null;
  playerSpawn: GridPoint;
  playerSpawnYaw: number;
  entitySpawn: GridPoint;
  lockedDoorGrids: GridPoint[];
  rooms: RoomZone[];
  lockers: LockerDef[];
  wallSigns: SignDef[];
  props: PropDef[];
  lamps: LampSpec[];
  glassPatches: Array<{ gx: number; gz: number; radius: number }>;
  waterPuddles: Array<{ gx: number; gz: number; radius: number }>;
  bloodSpots: Array<{ gx: number; gz: number; s: number; r: number }>;
  patrolWaypoints: GridPoint[];
  titleShowcase: {
    camX: number;
    camZ: number;
    lookX: number;
    lookZ: number;
    entX: number;
    entZ: number;
  };
}

export const TILE_SIZE = 3.0;
export const WALL_HEIGHT = 3.5;

/**
 * FLOOR 3: RESEARCH LAB (LANTAI 3: LABORATORIUM RISET) — 25x15 Grid
 */
export const FLOOR_3_CONFIG: FloorConfig = {
  id: 'floor3',
  floorNumber: 3,
  theme: 'clinical',
  title: 'LANTAI 3 — LABORATORIUM RISET',
  subtitle: 'THE QUINTILUM • SEKTOR RISET',
  nextFloorId: 'floor2',
  prevFloorId: null,
  keyLabel: 'Kartu Akses Lab L3',
  lockedRoomLabel: 'Ruang Kontrol',
  exitLabel: 'Tangga Turun (Lantai 2)',
  hasExitGate: false,
  width: 25,
  height: 15,
  rawMap: [
    '#########################', // 00
    '#....#.............#....#', // 01 Server | Koridor Utara | Chem Timur
    '#....#.............#....#', // 02
    '#....D.#####D#####.D....#', // 03
    '#....#.#.........#.#....#', // 04
    '#....#.#.........#.######', // 05
    '##D###.#.........#.#....#', // 06
    '#....#.D.........D......#', // 07 Open Stairwell Archway (19,7) -> Tangga Sekolah ke Lantai 2!
    '#....#.#.........#.#....#', // 08
    '#....#.#.........#.######', // 09
    '#....#.#.........#.#....#', // 10
    '#....D.#####D#####.L....#', // 11 L(19,11) -> Ruang Kontrol
    '#....#.............#....#', // 12
    '#....#.............#....#', // 13
    '#########################', // 14
  ],
  fuseBoxGrid: { x: 18, z: 6 },
  fuseBoxFacing: 'W',
  exitGrid: { x: 19, z: 7 },
  exitFacing: 'W',
  stairUpGrid: null,
  playerSpawn: { x: 12, z: 13 },
  playerSpawnYaw: 0,
  entitySpawn: { x: 12, z: 1 },
  lockedDoorGrids: [{ x: 19, z: 11 }],
  rooms: [
    { id: 'main_chamber', name: 'Ruang Utama (Main Chamber)', shortName: 'RUANG UTAMA', minX: 8, maxX: 16, minZ: 4, maxZ: 10, lightColor: 0x5be7f5, lightIntensity: 1.0 },
    { id: 'server_room', name: 'Ruang Server', shortName: 'R. SERVER', minX: 1, maxX: 4, minZ: 1, maxZ: 5, lightColor: 0x62b4d9, lightIntensity: 0.85 },
    { id: 'chem_west', name: 'Gudang Kimia Barat', shortName: 'KIMIA BARAT', minX: 1, maxX: 4, minZ: 7, maxZ: 13, lightColor: 0x76d69d, lightIntensity: 0.82 },
    { id: 'chem_east', name: 'Gudang Kimia Timur', shortName: 'KIMIA TIMUR', minX: 20, maxX: 23, minZ: 1, maxZ: 4, lightColor: 0x8ad99e, lightIntensity: 0.84 },
    { id: 'control_room', name: 'Ruang Kontrol', shortName: 'R. KONTROL', minX: 20, maxX: 23, minZ: 10, maxZ: 13, lightColor: 0xe6885c, lightIntensity: 0.9, isLocked: true },
    { id: 'stairs_down', name: 'Tangga Turun (Lantai 2)', shortName: 'TANGGA ↓', minX: 20, maxX: 23, minZ: 6, maxZ: 8, lightColor: 0x7cd4c2, lightIntensity: 0.95 },
    { id: 'decon_north', name: 'Bilik Dekontaminasi Utara', shortName: 'DEKONT. UTARA', minX: 10, maxX: 14, minZ: 1, maxZ: 2, lightColor: 0x8fd6cc, lightIntensity: 0.88 },
    { id: 'decon_south', name: 'Bilik Dekontaminasi Selatan', shortName: 'DEKONT. SELATAN', minX: 10, maxX: 14, minZ: 12, maxZ: 13, lightColor: 0x8fd6cc, lightIntensity: 0.92 },
  ],
  lockers: [
    { id: 'L01', x: 6, z: 13, facing: 'N', roomId: 'perimeter' },
    { id: 'L02', x: 18, z: 13, facing: 'N', roomId: 'perimeter' },
    { id: 'L03', x: 6, z: 1, facing: 'S', roomId: 'perimeter' },
    { id: 'L04', x: 18, z: 1, facing: 'S', roomId: 'perimeter' },
    { id: 'L05', x: 1, z: 2, facing: 'E', roomId: 'server_room' },
    { id: 'L06', x: 1, z: 12, facing: 'E', roomId: 'chem_west' },
    { id: 'L07', x: 23, z: 2, facing: 'W', roomId: 'chem_east' },
    { id: 'L08', x: 23, z: 12, facing: 'W', roomId: 'control_room' },
    { id: 'L09', x: 9, z: 4, facing: 'S', roomId: 'main_chamber' },
    { id: 'L10', x: 15, z: 10, facing: 'N', roomId: 'main_chamber' },
  ],
  wallSigns: [
    { gx: 12, gz: 12, facing: 'S', title: 'RUANG UTAMA', subtitle: 'BILIK DEKONTAMINASI SELATAN', style: 'clinical', height: 2.35 },
    { gx: 12, gz: 2, facing: 'N', title: 'RUANG UTAMA', subtitle: 'BILIK DEKONTAMINASI UTARA', style: 'clinical', height: 2.35 },
    { gx: 6, gz: 2, facing: 'E', title: '← RUANG SERVER', subtitle: 'DATA & JARINGAN', style: 'clinical', height: 2.25 },
    { gx: 6, gz: 12, facing: 'E', title: '← GUDANG KIMIA', subtitle: 'REAGEN BERBAHAYA', style: 'warning', height: 2.25 },
    { gx: 18, gz: 2, facing: 'W', title: 'GUDANG KIMIA →', subtitle: 'PENYIMPANAN TIMUR', style: 'warning', height: 2.25 },
    { gx: 18, gz: 12, facing: 'W', title: 'RUANG KONTROL →', subtitle: 'TERKUNCI • KARTU AKSES L3', style: 'warning', height: 2.25 },
    { gx: 18, gz: 8, facing: 'W', title: 'TANGGA TURUN →', subtitle: 'AKSES TERBUKA KE LANTAI 2', style: 'exit', height: 2.3 },
    { gx: 8, gz: 13, facing: 'N', title: 'KORIDOR MELINGKAR', subtitle: 'SEKTOR LAB LANTAI 3', style: 'clinical', height: 2.25 },
    { gx: 16, gz: 1, facing: 'S', title: 'KORIDOR MELINGKAR', subtitle: 'AKSES TANGGA TIMUR →', style: 'clinical', height: 2.25 },
  ],
  props: [
    { kind: 'cryo_tank', gx: 9, gz: 5, offsetX: -0.2, offsetZ: -0.2, rotY: 0, collides: true, radius: 0.65 },
    { kind: 'cryo_tank', gx: 15, gz: 5, offsetX: 0.2, offsetZ: -0.2, rotY: 0, collides: true, radius: 0.65 },
    { kind: 'cryo_tank', gx: 9, gz: 9, offsetX: -0.2, offsetZ: 0.2, rotY: 0, collides: true, radius: 0.65 },
    { kind: 'cryo_tank', gx: 15, gz: 9, offsetX: 0.2, offsetZ: 0.2, rotY: 0, collides: true, radius: 0.65 },
    { kind: 'operating_table', gx: 12, gz: 7, offsetX: 0, offsetZ: 0, rotY: Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'crt_desk', gx: 12, gz: 5, offsetX: 0, offsetZ: -0.35, rotY: 0, collides: true, radius: 0.68 },
    { kind: 'crt_desk', gx: 12, gz: 9, offsetX: 0, offsetZ: 0.35, rotY: Math.PI, collides: true, radius: 0.68 },
    { kind: 'cart', gx: 10, gz: 7, offsetX: -0.3, offsetZ: 0.4, rotY: 0.4, collides: false },
    { kind: 'cart', gx: 14, gz: 7, offsetX: 0.3, offsetZ: -0.4, rotY: -0.3, collides: false },
    { kind: 'bp_monitor', gx: 11, gz: 7, offsetX: -0.35, offsetZ: -0.55, rotY: 0.5, collides: true, radius: 0.34 },
    { kind: 'oxygen_trolley', gx: 13, gz: 7, offsetX: 0.45, offsetZ: 0.55, rotY: -0.6, collides: true, radius: 0.3 },
    { kind: 'overbed_table', gx: 12, gz: 6, offsetX: 0.65, offsetZ: 0.25, rotY: 0, collides: true, radius: 0.4 },
    { kind: 'decon_arch', gx: 10, gz: 1, offsetX: 0, offsetZ: 1.5, rotY: Math.PI / 2, collides: false },
    { kind: 'decon_arch', gx: 14, gz: 1, offsetX: 0, offsetZ: 1.5, rotY: Math.PI / 2, collides: false },
    { kind: 'decon_arch', gx: 10, gz: 12, offsetX: 0, offsetZ: 1.5, rotY: Math.PI / 2, collides: false },
    { kind: 'decon_arch', gx: 14, gz: 12, offsetX: 0, offsetZ: 1.5, rotY: Math.PI / 2, collides: false },
    { kind: 'server_rack', gx: 2, gz: 1, offsetX: 0, offsetZ: -0.7, rotY: 0, collides: true, radius: 0.58 },
    { kind: 'server_rack', gx: 3, gz: 1, offsetX: 0, offsetZ: -0.7, rotY: 0, collides: true, radius: 0.58 },
    { kind: 'server_rack', gx: 4, gz: 1, offsetX: 0.3, offsetZ: -0.7, rotY: 0, collides: true, radius: 0.58 },
    { kind: 'server_rack', gx: 1, gz: 4, offsetX: -0.75, offsetZ: 0, rotY: Math.PI / 2, collides: true, radius: 0.58 },
    { kind: 'crt_desk', gx: 3, gz: 4, offsetX: 0.2, offsetZ: 0.3, rotY: Math.PI, collides: true, radius: 0.68 },
    { kind: 'glb_file_cabinet', gx: 4, gz: 3, offsetX: 0.72, offsetZ: 0, rotY: -Math.PI / 2, collides: true, radius: 0.56 },
    { kind: 'chem_shelf', gx: 1, gz: 8, offsetX: -0.8, offsetZ: 0, rotY: Math.PI / 2, collides: true, radius: 0.55 },
    { kind: 'glb_bookcase', gx: 1, gz: 10, offsetX: -0.95, offsetZ: 0, rotY: Math.PI / 2, collides: true, radius: 0.52 },
    { kind: 'glb_file_cabinet', gx: 4, gz: 13, offsetX: 0, offsetZ: 0.85, rotY: Math.PI, collides: true, radius: 0.56 },
    { kind: 'glb_desk', gx: 3, gz: 9, offsetX: 0.2, offsetZ: 0, rotY: -Math.PI / 2, collides: true, radius: 0.62 },
    { kind: 'cart', gx: 4, gz: 8, offsetX: 0.3, offsetZ: -0.2, rotY: 0.5, collides: false },
    { kind: 'chem_shelf', gx: 21, gz: 1, offsetX: 0, offsetZ: -0.8, rotY: 0, collides: true, radius: 0.55 },
    { kind: 'glb_bookcase', gx: 22, gz: 1, offsetX: 0, offsetZ: -0.95, rotY: 0, collides: true, radius: 0.52 },
    { kind: 'glb_file_cabinet', gx: 23, gz: 2, offsetX: 0.82, offsetZ: 0, rotY: -Math.PI / 2, collides: true, radius: 0.56 },
    { kind: 'glb_desk', gx: 21, gz: 4, offsetX: 0, offsetZ: 0.65, rotY: Math.PI, collides: true, radius: 0.62 },
    { kind: 'crt_desk', gx: 21, gz: 10, offsetX: 0, offsetZ: -0.65, rotY: 0, collides: true, radius: 0.7 },
    { kind: 'glb_desk_corner', gx: 22, gz: 13, offsetX: 0.15, offsetZ: 0.35, rotY: Math.PI, collides: true, radius: 0.68 },
    { kind: 'server_rack', gx: 23, gz: 10, offsetX: 0.7, offsetZ: -0.4, rotY: -Math.PI / 2, collides: true, radius: 0.55 },
    { kind: 'glb_file_cabinet', gx: 20, gz: 13, offsetX: -0.2, offsetZ: 0.85, rotY: Math.PI, collides: true, radius: 0.56 },
    { kind: 'glb_file_cabinet', gx: 11, gz: 5, offsetX: 0, offsetZ: -0.85, rotY: 0, collides: true, radius: 0.56 },
  ],
  lamps: [
    { gx: 10, gz: 6, color: 0x4de2f2, intensity: 1.85, hasLight: true },
    { gx: 14, gz: 6, color: 0x4de2f2, intensity: 1.85, hasLight: true },
    { gx: 12, gz: 8, color: 0x62ecf7, intensity: 1.7, hasLight: true },
    { gx: 12, gz: 1.5, color: 0x8fd6cc, intensity: 1.55, hasLight: true, alarmRed: true },
    { gx: 7, gz: 1.5, color: 0x8db8c2, intensity: 1.25, hasLight: true, alarmRed: true },
    { gx: 17, gz: 1.5, color: 0x8db8c2, intensity: 1.25, hasLight: true, alarmRed: true },
    { gx: 12, gz: 12.5, color: 0x9de0d4, intensity: 1.75, hasLight: true, alarmRed: true },
    { gx: 7, gz: 12.5, color: 0x8db8c2, intensity: 1.25, hasLight: true, alarmRed: true },
    { gx: 17, gz: 12.5, color: 0x8db8c2, intensity: 1.25, hasLight: true, alarmRed: true },
    { gx: 6, gz: 7, color: 0x94b8c4, intensity: 1.35, hasLight: true, alarmRed: true },
    { gx: 18, gz: 7, color: 0xd9924c, intensity: 1.6, hasLight: true, alarmRed: true },
    { gx: 3, gz: 3, color: 0x5aaad6, intensity: 1.5, hasLight: true },
    { gx: 3, gz: 10, color: 0x70cf95, intensity: 1.4, hasLight: true },
    { gx: 22, gz: 2, color: 0x7ed49b, intensity: 1.45, hasLight: true },
    { gx: 22, gz: 11, color: 0xe87a54, intensity: 1.55, hasLight: true },
  ],
  glassPatches: [
    { gx: 6, gz: 5, radius: 0.88 },
    { gx: 6, gz: 9, radius: 0.88 },
    { gx: 18, gz: 4, radius: 0.88 },
    { gx: 18, gz: 9, radius: 0.88 },
    { gx: 9, gz: 2, radius: 0.85 },
    { gx: 15, gz: 12, radius: 0.85 },
    { gx: 11, gz: 7, radius: 0.82 },
    { gx: 3, gz: 8, radius: 0.85 },
  ],
  waterPuddles: [],
  bloodSpots: [
    { gx: 12, gz: 7, s: 1.9, r: 0.4 },
    { gx: 6, gz: 7, s: 1.5, r: 1.2 },
    { gx: 18, gz: 7, s: 1.6, r: 2.1 },
    { gx: 12, gz: 2, s: 1.8, r: -0.7 },
    { gx: 3, gz: 3, s: 1.4, r: 0.9 },
    { gx: 22, gz: 11, s: 1.5, r: 1.8 },
  ],
  patrolWaypoints: [
    { x: 12, z: 1 }, { x: 6, z: 2 }, { x: 18, z: 2 }, { x: 3, z: 3 },
    { x: 22, z: 3 }, { x: 6, z: 7 }, { x: 18, z: 7 }, { x: 10, z: 7 },
    { x: 14, z: 7 }, { x: 12, z: 5 }, { x: 12, z: 9 }, { x: 3, z: 10 },
    { x: 6, z: 12 }, { x: 12, z: 12 }, { x: 18, z: 12 }, { x: 21, z: 11 },
  ],
  titleShowcase: { camX: 7.5, camZ: 1.5, lookX: 17.5, lookZ: 1.5, entX: 12.5, entZ: 1.5 },
};

/**
 * FLOOR 2: HOSPITAL WARD (LANTAI 2: BANGSAL RUMAH SAKIT) — 29x11 Long Corridor Grid
 */
export const FLOOR_2_CONFIG: FloorConfig = {
  id: 'floor2',
  floorNumber: 2,
  theme: 'clinical',
  title: 'LANTAI 2 — BANGSAL RUMAH SAKIT',
  subtitle: 'THE QUINTILUM • BANGSAL RAWAT INAP',
  nextFloorId: 'floor1',
  prevFloorId: 'floor3',
  keyLabel: 'Kartu Akses Bangsal L2',
  lockedRoomLabel: 'Ruang Isolasi',
  exitLabel: 'Tangga Turun (Basement)',
  hasExitGate: false,
  width: 29,
  height: 11,
  rawMap: [
    '#############################', // 00
    '#####...#...#...#...#...#####', // 01 Nurse(5-7)|Patient(9-11)|LockersN(13-15)|Isolasi(17-19)|EastN(21-23)
    '#####...#...#...#...#...#####', // 02
    '#####...#...#...#...#...#####', // 03
    '#...##D###D###D###L###D##...#', // 04 StairsUp(1-3) | D(6,4) D(10,4) D(14,4) L(18,4) D(22,4) | StairsDown(25-27)
    '#...........................#', // 05 Open Long Corridor all the way to Open East Stairwell -> Floor 1 Basement!
    '#...###D####D####D####D##...#', // 06 D(7,6) D(12,6) D(17,6) D(22,6)
    '#####.....#...#.....#...#####', // 07 WestWing(5-9)|LockersS(11-13)|Gurneys(15-19)|EastS(21-23)
    '#####.....D...#.....D...#####', // 08 Connecting loop doors D(10,8) & D(20,8)!
    '#####.....#...#.....#...#####', // 09
    '#############################', // 10
  ],
  fuseBoxGrid: { x: 23, z: 5 },
  fuseBoxFacing: 'S',
  exitGrid: { x: 24, z: 5 },
  exitFacing: 'W',
  stairUpGrid: { x: 2, z: 5 },
  playerSpawn: { x: 4, z: 5 },
  playerSpawnYaw: -Math.PI / 2, // Facing East down the Long Corridor!
  entitySpawn: { x: 21, z: 5 },
  lockedDoorGrids: [{ x: 18, z: 4 }],
  rooms: [
    { id: 'stairs_up', name: 'Tangga Naik (Lantai 3)', shortName: 'TANGGA ↑', minX: 1, maxX: 3, minZ: 4, maxZ: 6, lightColor: 0x7cd4c2, lightIntensity: 0.9 },
    { id: 'nurse_station', name: 'Ruang Perawat', shortName: 'R. PERAWAT', minX: 5, maxX: 7, minZ: 1, maxZ: 3, lightColor: 0x99d1c2, lightIntensity: 0.88 },
    { id: 'patient_rooms', name: 'Kamar Pasien', shortName: 'K. PASIEN', minX: 9, maxX: 11, minZ: 1, maxZ: 3, lightColor: 0x8fb5ba, lightIntensity: 0.78 },
    { id: 'lockers_north', name: 'Ruang Loker Utara', shortName: 'LOKER', minX: 13, maxX: 15, minZ: 1, maxZ: 3, lightColor: 0x9eb8b3, lightIntensity: 0.78 },
    { id: 'isolation_room', name: 'Ruang Isolasi', shortName: 'ISOLASI', minX: 17, maxX: 19, minZ: 1, maxZ: 3, lightColor: 0xd44642, lightIntensity: 0.92, isLocked: true },
    { id: 'east_wing_n', name: 'Sayap Timur Utara', shortName: 'SAYAP TIMUR', minX: 21, maxX: 23, minZ: 1, maxZ: 3, lightColor: 0x89aba8, lightIntensity: 0.8 },
    { id: 'west_wing', name: 'Sayap Barat', shortName: 'SAYAP BARAT', minX: 5, maxX: 9, minZ: 7, maxZ: 9, lightColor: 0x8ba8b8, lightIntensity: 0.82 },
    { id: 'lockers_south', name: 'Ruang Loker Selatan', shortName: 'LOKER', minX: 11, maxX: 13, minZ: 7, maxZ: 9, lightColor: 0x9eb8b3, lightIntensity: 0.78 },
    { id: 'gurneys', name: 'Area Brankar', shortName: 'BRANKAR', minX: 15, maxX: 19, minZ: 7, maxZ: 9, lightColor: 0xb8a98a, lightIntensity: 0.84 },
    { id: 'east_wing_s', name: 'Sayap Timur Selatan', shortName: 'SAYAP TIMUR', minX: 21, maxX: 23, minZ: 7, maxZ: 9, lightColor: 0x89aba8, lightIntensity: 0.8 },
    { id: 'stairs_down_l2', name: 'Tangga Turun (Basement)', shortName: 'TANGGA ↓', minX: 25, maxX: 27, minZ: 4, maxZ: 6, lightColor: 0xe08d55, lightIntensity: 0.92 },
  ],
  lockers: [
    { id: 'L2_01', x: 13, z: 1, facing: 'S', roomId: 'lockers_north' },
    { id: 'L2_02', x: 15, z: 1, facing: 'S', roomId: 'lockers_north' },
    { id: 'L2_03', x: 11, z: 9, facing: 'N', roomId: 'lockers_south' },
    { id: 'L2_04', x: 13, z: 9, facing: 'N', roomId: 'lockers_south' },
    { id: 'L2_05', x: 5, z: 1, facing: 'S', roomId: 'nurse_station' },
    { id: 'L2_06', x: 9, z: 1, facing: 'S', roomId: 'patient_rooms' },
    { id: 'L2_07', x: 5, z: 9, facing: 'N', roomId: 'west_wing' },
    { id: 'L2_08', x: 15, z: 9, facing: 'N', roomId: 'gurneys' },
    { id: 'L2_09', x: 23, z: 1, facing: 'S', roomId: 'east_wing_n' },
    { id: 'L2_10', x: 23, z: 9, facing: 'N', roomId: 'east_wing_s' },
  ],
  wallSigns: [
    { gx: 5, gz: 5, facing: 'S', title: 'BANGSAL LANTAI 2', subtitle: 'LORONG UTAMA PANJANG →', style: 'clinical', height: 2.3 },
    { gx: 4, gz: 5, facing: 'S', title: '← TANGGA NAIK', subtitle: 'KEMBALI KE LANTAI 3', style: 'exit', height: 2.25 },
    { gx: 7, gz: 5, facing: 'S', title: 'RUANG PERAWAT ↑', subtitle: 'SAYAP BARAT ↓', style: 'clinical', height: 2.25 },
    { gx: 11, gz: 5, facing: 'S', title: 'KAMAR PASIEN ↑', subtitle: 'LOKER SELATAN ↓', style: 'clinical', height: 2.25 },
    { gx: 15, gz: 5, facing: 'S', title: 'LOKER UTARA ↑', subtitle: 'AREA BRANKAR ↓', style: 'clinical', height: 2.25 },
    { gx: 17, gz: 5, facing: 'S', title: 'RUANG ISOLASI ↑', subtitle: 'TERKUNCI • KARTU AKSES L2', style: 'warning', height: 2.3 },
    { gx: 21, gz: 5, facing: 'S', title: 'SAYAP TIMUR', subtitle: 'TANGGA BASEMENT →', style: 'warning', height: 2.25 },
    { gx: 23, gz: 5, facing: 'N', title: 'TANGGA TURUN →', subtitle: 'AKSES TERBUKA KE BASEMENT', style: 'exit', height: 2.3 },
  ],
  props: [
    // Ruang Perawat (5..7, 1..3)
    { kind: 'glb_desk_corner', gx: 6, gz: 1, offsetX: 0, offsetZ: -0.45, rotY: 0, collides: true, radius: 0.68 },
    { kind: 'glb_file_cabinet', gx: 7, gz: 2, offsetX: 0.85, offsetZ: 0, rotY: -Math.PI / 2, collides: true, radius: 0.56 },
    { kind: 'glb_bookcase', gx: 5, gz: 3, offsetX: -0.95, offsetZ: 0, rotY: Math.PI / 2, collides: true, radius: 0.52 },
    { kind: 'bp_monitor', gx: 7, gz: 1, offsetX: 0.55, offsetZ: -0.55, rotY: -0.7, collides: true, radius: 0.34 },
    // Kamar Pasien (9..11, 1..3)
    { kind: 'bed', gx: 11, gz: 1, offsetX: 0.35, offsetZ: -0.4, rotY: -Math.PI / 2, collides: true, radius: 0.72 },
    { kind: 'iv_stand', gx: 11, gz: 2, offsetX: 0.65, offsetZ: -0.2, rotY: 0.3, collides: false },
    { kind: 'ward_locker', gx: 10, gz: 1, offsetX: -0.1, offsetZ: -0.8, rotY: 0, collides: true, radius: 0.36 },
    { kind: 'cart', gx: 9, gz: 2, offsetX: -0.5, offsetZ: 0.2, rotY: 0.3, collides: false },
    // Ruang Loker Utara (13..15, 1..3)
    { kind: 'bench', gx: 14, gz: 2, offsetX: 0, offsetZ: 0.2, rotY: 0, collides: true, radius: 0.45 },
    // Ruang Isolasi (17..19, 1..3)
    { kind: 'bed', gx: 17, gz: 1, offsetX: -0.35, offsetZ: -0.35, rotY: Math.PI / 2, collides: true, radius: 0.72 },
    { kind: 'oxygen_trolley', gx: 17, gz: 2, offsetX: -0.65, offsetZ: 0.1, rotY: 0.6, collides: true, radius: 0.3 },
    { kind: 'overbed_table', gx: 18, gz: 1, offsetX: 0.1, offsetZ: -0.55, rotY: 0, collides: true, radius: 0.4 },
    { kind: 'glb_file_cabinet', gx: 19, gz: 1, offsetX: 0.82, offsetZ: -0.2, rotY: -Math.PI / 2, collides: true, radius: 0.56 },
    { kind: 'glb_desk', gx: 19, gz: 2, offsetX: 0.45, offsetZ: 0.2, rotY: -Math.PI / 2, collides: true, radius: 0.62 },
    // Sayap Timur Utara (21..23, 1..3)
    { kind: 'bed', gx: 21, gz: 1, offsetX: -0.35, offsetZ: -0.35, rotY: Math.PI / 2, collides: true, radius: 0.72 },
    { kind: 'iv_stand', gx: 21, gz: 2, offsetX: -0.6, offsetZ: -0.1, rotY: -0.4, collides: false },
    { kind: 'glb_bookcase', gx: 22, gz: 1, offsetX: 0, offsetZ: -0.95, rotY: 0, collides: true, radius: 0.52 },
    { kind: 'wheelchair', gx: 23, gz: 3, offsetX: 0.35, offsetZ: 0.3, rotY: -2.1, collides: true, radius: 0.45 },
    // Sayap Barat (5..9, 7..9)
    { kind: 'bed', gx: 6, gz: 9, offsetX: 0, offsetZ: 0.5, rotY: 0, collides: true, radius: 0.72 },
    { kind: 'ward_locker', gx: 7, gz: 9, offsetX: 0, offsetZ: 0.85, rotY: Math.PI, collides: true, radius: 0.36 },
    { kind: 'bed', gx: 8, gz: 9, offsetX: 0, offsetZ: 0.5, rotY: 0, collides: true, radius: 0.72 },
    { kind: 'privacy_screen', gx: 7, gz: 8, offsetX: 0, offsetZ: 0.35, rotY: Math.PI / 2, collides: true, radius: 0.45 },
    { kind: 'glb_file_cabinet', gx: 9, gz: 7, offsetX: 0.85, offsetZ: 0, rotY: -Math.PI / 2, collides: true, radius: 0.56 },
    { kind: 'glb_desk', gx: 7, gz: 7, offsetX: 0, offsetZ: -0.55, rotY: 0, collides: true, radius: 0.62 },
    { kind: 'wheelchair', gx: 5, gz: 7, offsetX: -0.4, offsetZ: -0.3, rotY: 0.9, collides: true, radius: 0.45 },
    // Ruang Loker Selatan (11..13, 7..9)
    { kind: 'bench', gx: 12, gz: 8, offsetX: 0, offsetZ: -0.2, rotY: 0, collides: true, radius: 0.45 },
    // Area Brankar / Gurneys (15..19, 7..9)
    { kind: 'operating_table', gx: 16, gz: 8, offsetX: 0, offsetZ: 0, rotY: 0, collides: true, radius: 0.7 },
    { kind: 'operating_table', gx: 18, gz: 8, offsetX: 0, offsetZ: 0.2, rotY: 0.15, collides: true, radius: 0.7 },
    { kind: 'privacy_screen', gx: 17, gz: 9, offsetX: 0, offsetZ: 0.55, rotY: 0, collides: true, radius: 0.45 },
    { kind: 'bp_monitor', gx: 15, gz: 8, offsetX: -0.55, offsetZ: 0.2, rotY: 0.8, collides: true, radius: 0.34 },
    { kind: 'cart', gx: 19, gz: 7, offsetX: 0.4, offsetZ: -0.3, rotY: -0.4, collides: false },
    // Sayap Timur Selatan (21..23, 7..9)
    { kind: 'bed', gx: 21, gz: 9, offsetX: -0.35, offsetZ: 0.4, rotY: Math.PI / 2, collides: true, radius: 0.72 },
    { kind: 'overbed_table', gx: 22, gz: 9, offsetX: 0, offsetZ: 0.55, rotY: Math.PI, collides: true, radius: 0.4 },
    { kind: 'glb_file_cabinet', gx: 23, gz: 7, offsetX: 0.85, offsetZ: -0.2, rotY: -Math.PI / 2, collides: true, radius: 0.56 },
    // Long Corridor eerie hospital clutter (pushed to edges so corridor stays clear!)
    { kind: 'wheelchair', gx: 9, gz: 5, offsetX: 0, offsetZ: -0.95, rotY: 0.4, collides: false },
    { kind: 'debris_pile', gx: 14, gz: 5, offsetX: 0.2, offsetZ: -1.05, rotY: 0.7, collides: false },
    { kind: 'cart', gx: 19, gz: 5, offsetX: 0, offsetZ: 0.95, rotY: -0.3, collides: false },
  ],
  lamps: [
    // Long Corridor spine lights (dramatic receding perspective!)
    { gx: 4, gz: 5, color: 0x99d4c4, intensity: 1.75, hasLight: true, alarmRed: true },
    { gx: 8, gz: 5, color: 0x92bab0, intensity: 1.45, hasLight: true, alarmRed: true },
    { gx: 12, gz: 5, color: 0xc93a32, intensity: 1.45, hasLight: true, alarmRed: true },
    { gx: 16, gz: 5, color: 0x92bab0, intensity: 1.45, hasLight: true, alarmRed: true },
    { gx: 20, gz: 5, color: 0x92bab0, intensity: 1.45, hasLight: true, alarmRed: true },
    { gx: 23, gz: 5, color: 0xd9924c, intensity: 1.65, hasLight: true, alarmRed: true },
    // Side wing lights
    { gx: 6, gz: 2, color: 0x9ad4c4, intensity: 1.45, hasLight: true },
    { gx: 10, gz: 2, color: 0x8fb5ba, intensity: 1.35, hasLight: true },
    { gx: 14, gz: 2, color: 0x9eb8b3, intensity: 1.3, hasLight: true },
    { gx: 18, gz: 2, color: 0xd43832, intensity: 1.65, hasLight: true },
    { gx: 22, gz: 2, color: 0x89aba8, intensity: 1.35, hasLight: true },
    { gx: 7, gz: 8, color: 0x8ba8b8, intensity: 1.4, hasLight: true },
    { gx: 12, gz: 8, color: 0x9eb8b3, intensity: 1.3, hasLight: true },
    { gx: 17, gz: 8, color: 0xc2b088, intensity: 1.45, hasLight: true },
    { gx: 22, gz: 8, color: 0x89aba8, intensity: 1.35, hasLight: true },
  ],
  glassPatches: [
    { gx: 6, gz: 5, radius: 0.85 },
    { gx: 11, gz: 5, radius: 0.88 },
    { gx: 15, gz: 5, radius: 0.88 },
    { gx: 20, gz: 5, radius: 0.85 },
    { gx: 7, gz: 8, radius: 0.82 },
    { gx: 17, gz: 7, radius: 0.82 },
    { gx: 22, gz: 3, radius: 0.82 },
  ],
  waterPuddles: [],
  bloodSpots: [
    { gx: 14, gz: 5, s: 1.9, r: 0.6 },
    { gx: 18, gz: 5, s: 1.5, r: 1.7 },
    { gx: 18, gz: 2, s: 1.8, r: 0.3 },
    { gx: 17, gz: 8, s: 1.7, r: -0.9 },
    { gx: 7, gz: 8, s: 1.4, r: 2.1 },
  ],
  patrolWaypoints: [
    { x: 6, z: 5 }, { x: 10, z: 5 }, { x: 14, z: 5 }, { x: 18, z: 5 }, { x: 22, z: 5 },
    { x: 6, z: 2 }, { x: 10, z: 2 }, { x: 14, z: 2 }, { x: 18, z: 2 }, { x: 22, z: 2 },
    { x: 7, z: 8 }, { x: 12, z: 8 }, { x: 17, z: 8 }, { x: 22, z: 8 },
  ],
  titleShowcase: { camX: 6, camZ: 5, lookX: 18, lookZ: 5, entX: 13, entZ: 5 },
};

/**
 * FLOOR 1 / BASEMENT: UTILITY & SEWER (LANTAI 1 / BASEMENT: UTILITAS & PEMBUANGAN) — 25x13 Grid
 */
export const FLOOR_1_CONFIG: FloorConfig = {
  id: 'floor1',
  floorNumber: 1,
  theme: 'basement',
  title: 'LANTAI 1 — BASEMENT: UTILITAS & PEMBUANGAN',
  subtitle: 'THE QUINTILUM • SEKTOR BASEMENT B1',
  nextFloorId: null,
  prevFloorId: 'floor2',
  keyLabel: 'Kartu Akses Utilitas B1',
  lockedRoomLabel: 'Ruang Generator Bising',
  exitLabel: 'Pintu Keluar Utama',
  hasExitGate: true,
  width: 25,
  height: 13,
  rawMap: [
    '#########################', // 00
    '########..........#######', // 01 Lorong Pipa Bocor Utara (1-tile sempit: 8..17)
    '########.########.#######', // 02 Dinding utilitas padat memisahkan lorong pipa utara!
    '#####..D.#......D.....###', // 03 Ruang Katup Barat(5..6) -> D(7,3) -> x=8 | Lorong Pompa(10..15) -> D(16,3) -> Timur
    '#...##.#.#..###L###...###', // 04 StairsUp(1..3) | Sekat Pilar(9,4) | L(15,4) Ruang Generator Bising (Terkunci)
    '#...........#.....#...E.#', // 05 Main Utility Spine -> Generator(13..17) -> Exit Gate E(22,5) -> Freedom(23,5)!
    '#...##.#....#.....#...###', // 06
    '#####.......#.....#...###', // 07
    '#####.######.######...###', // 08 Passages to Dead Ends & Water Puddles
    '#####.#....#.#........###', // 09 Dead End 1 (5) | Dead End 2 (7..10) | Water Puddles (14..21)
    '#####.#..#.#.#..##....###', // 10
    '#####....#...#........###', // 11
    '#########################', // 12
  ],
  fuseBoxGrid: { x: 21, z: 4 },
  fuseBoxFacing: 'W',
  exitGrid: { x: 22, z: 5 },
  exitFacing: 'W',
  stairUpGrid: { x: 2, z: 5 },
  playerSpawn: { x: 4, z: 5 },
  playerSpawnYaw: -Math.PI / 2,
  entitySpawn: { x: 19, z: 10 },
  lockedDoorGrids: [{ x: 15, z: 4 }],
  rooms: [
    { id: 'stairs_up_b1', name: 'Tangga Naik (Lantai 2)', shortName: 'TANGGA ↑', minX: 1, maxX: 3, minZ: 4, maxZ: 6, lightColor: 0xc29e6b, lightIntensity: 0.85 },
    { id: 'pillars', name: 'Area Pilar Beton', shortName: 'PILAR BETON', minX: 5, maxX: 11, minZ: 3, maxZ: 7, lightColor: 0x8ea39d, lightIntensity: 0.78 },
    { id: 'pipe_corridor', name: 'Lorong Pipa Bocor', shortName: 'PIPA BOCOR', minX: 8, maxX: 17, minZ: 1, maxZ: 3, lightColor: 0x6ea69e, lightIntensity: 0.76 },
    { id: 'generator_room', name: 'Ruang Generator Bising', shortName: 'GENERATOR', minX: 13, maxX: 17, minZ: 5, maxZ: 7, lightColor: 0xd93829, lightIntensity: 1.0, isLocked: true },
    { id: 'dead_end_1', name: 'Jalan Buntu Barat', shortName: 'BUNTU 1', minX: 5, maxX: 8, minZ: 9, maxZ: 11, lightColor: 0x7a8580, lightIntensity: 0.65 },
    { id: 'dead_end_2', name: 'Jalan Buntu Tengah', shortName: 'BUNTU 2', minX: 10, maxX: 12, minZ: 9, maxZ: 11, lightColor: 0x7a8580, lightIntensity: 0.65 },
    { id: 'water_puddles', name: 'Area Genangan Air', shortName: 'GENANGAN AIR', minX: 14, maxX: 21, minZ: 9, maxZ: 11, lightColor: 0x5c9db8, lightIntensity: 0.8 },
    { id: 'exit_bay', name: 'Akses Pintu Keluar', shortName: 'EXIT', minX: 19, maxX: 21, minZ: 3, maxZ: 7, lightColor: 0xe69e4c, lightIntensity: 0.92 },
  ],
  lockers: [
    { id: 'B1_01', x: 5, z: 3, facing: 'E', roomId: 'pillars' },
    { id: 'B1_02', x: 11, z: 7, facing: 'W', roomId: 'pillars' },
    { id: 'B1_03', x: 8, z: 1, facing: 'S', roomId: 'pipe_corridor' },
    { id: 'B1_04', x: 17, z: 1, facing: 'S', roomId: 'pipe_corridor' },
    { id: 'B1_05', x: 8, z: 11, facing: 'N', roomId: 'dead_end_1' },
    { id: 'B1_06', x: 12, z: 11, facing: 'N', roomId: 'dead_end_2' },
    { id: 'B1_07', x: 14, z: 11, facing: 'N', roomId: 'water_puddles' },
    { id: 'B1_08', x: 21, z: 11, facing: 'N', roomId: 'water_puddles' },
    { id: 'B1_09', x: 13, z: 7, facing: 'E', roomId: 'generator_room' },
  ],
  wallSigns: [
    { gx: 4, gz: 5, facing: 'S', title: '← TANGGA NAIK', subtitle: 'KEMBALI KE LANTAI 2', style: 'exit', height: 2.25 },
    { gx: 6, gz: 5, facing: 'S', title: 'BASEMENT B1', subtitle: 'UTILITAS & PEMBUANGAN', style: 'warning', height: 2.3 },
    { gx: 10, gz: 1, facing: 'S', title: 'LORONG PIPA BOCOR', subtitle: 'AWAS AIR & KEBISINGAN', style: 'warning', height: 2.25 },
    { gx: 15, gz: 3, facing: 'N', title: 'RUANG GENERATOR', subtitle: 'TERKUNCI • KARTU AKSES B1', style: 'warning', height: 2.3 },
    { gx: 21, gz: 6, facing: 'W', title: 'PINTU KELUAR →', subtitle: 'PASANG 4 SEKERING UTAMA', style: 'exit', height: 2.3 },
    { gx: 18, gz: 11, facing: 'N', title: 'GENANGAN AIR', subtitle: 'JONGKOK [C] AGAR SENYAP', style: 'clinical', height: 2.2 },
  ],
  props: [
    // Noisy Generator Room (13..17, 5..7)
    { kind: 'generator', gx: 14, gz: 6, offsetX: -0.2, offsetZ: 0, rotY: 0, collides: true, radius: 0.72 },
    { kind: 'generator', gx: 16, gz: 6, offsetX: 0.2, offsetZ: 0, rotY: Math.PI, collides: true, radius: 0.72 },
    { kind: 'glb_file_cabinet', gx: 17, gz: 7, offsetX: 0.82, offsetZ: 0.1, rotY: -Math.PI / 2, collides: true, radius: 0.56 },
    // Leaking Pipes overhead along North Pipe Corridor & East Utility Spine!
    { kind: 'leaking_pipe', gx: 10, gz: 1, offsetX: 0, offsetZ: -0.6, rotY: 0, collides: false },
    { kind: 'leaking_pipe', gx: 13, gz: 1, offsetX: 0, offsetZ: -0.6, rotY: 0, collides: false },
    { kind: 'leaking_pipe', gx: 16, gz: 1, offsetX: 0, offsetZ: -0.6, rotY: 0, collides: false },
    { kind: 'leaking_pipe', gx: 19, gz: 5, offsetX: 0.6, offsetZ: 0, rotY: Math.PI / 2, collides: false },
    { kind: 'leaking_pipe', gx: 19, gz: 9, offsetX: 0.6, offsetZ: 0, rotY: Math.PI / 2, collides: false },
    // Utility clutter & GLB Interactive Cabinets / Shelves / Desks in Basement
    { kind: 'glb_bookcase', gx: 6, gz: 3, offsetX: 0, offsetZ: -0.95, rotY: 0, collides: true, radius: 0.52 },
    { kind: 'glb_file_cabinet', gx: 6, gz: 7, offsetX: 0, offsetZ: 0.85, rotY: Math.PI, collides: true, radius: 0.56 },
    { kind: 'glb_desk', gx: 10, gz: 7, offsetX: 0, offsetZ: 0.65, rotY: Math.PI, collides: true, radius: 0.62 },
    { kind: 'glb_file_cabinet', gx: 5, gz: 11, offsetX: -0.82, offsetZ: 0.1, rotY: Math.PI / 2, collides: true, radius: 0.56 },
    { kind: 'glb_file_cabinet', gx: 10, gz: 11, offsetX: -0.82, offsetZ: 0.1, rotY: Math.PI / 2, collides: true, radius: 0.56 },
    { kind: 'glb_file_cabinet', gx: 21, gz: 9, offsetX: 0.82, offsetZ: 0, rotY: -Math.PI / 2, collides: true, radius: 0.56 },
    { kind: 'glb_desk', gx: 15, gz: 11, offsetX: 0, offsetZ: 0.65, rotY: Math.PI, collides: true, radius: 0.62 },
    { kind: 'cart', gx: 10, gz: 9, offsetX: 0, offsetZ: -0.3, rotY: 0.4, collides: false },
    { kind: 'debris_pile', gx: 11, gz: 3, offsetX: 0, offsetZ: -0.8, rotY: 0.5, collides: false },
    { kind: 'debris_pile', gx: 17, gz: 11, offsetX: 0.2, offsetZ: 0.8, rotY: 1.9, collides: false },
    { kind: 'glb_bookcase', gx: 19, gz: 3, offsetX: 0, offsetZ: -0.95, rotY: 0, collides: true, radius: 0.52 },
  ],
  lamps: [
    // Concrete Pillars & West arrival
    { gx: 4, gz: 5, color: 0xc29e6b, intensity: 1.55, hasLight: true, alarmRed: true },
    { gx: 8, gz: 5, color: 0x8ea39d, intensity: 1.35, hasLight: true, alarmRed: true },
    { gx: 11, gz: 4, color: 0x8ea39d, intensity: 1.25, hasLight: true, alarmRed: true },
    // North Pipe Corridor
    { gx: 12, gz: 1, color: 0x6ea69e, intensity: 1.4, hasLight: true, alarmRed: true },
    { gx: 17, gz: 3, color: 0x7ea69e, intensity: 1.3, hasLight: true, alarmRed: true },
    // Noisy Generator Room (Dramatic Red Emergency Glow!)
    { gx: 15, gz: 6, color: 0xe63529, intensity: 1.9, hasLight: true },
    // Dead Ends & Water Puddles
    { gx: 6, gz: 11, color: 0x8f8a6e, intensity: 1.15, hasLight: true },
    { gx: 11, gz: 11, color: 0x8f8a6e, intensity: 1.15, hasLight: true },
    { gx: 17, gz: 10, color: 0x5c9db8, intensity: 1.4, hasLight: true, alarmRed: true },
    // East Exit Spine
    { gx: 20, gz: 5, color: 0xe69e4c, intensity: 1.7, hasLight: true, alarmRed: true },
  ],
  glassPatches: [
    { gx: 9, gz: 5, radius: 0.85 },
    { gx: 18, gz: 3, radius: 0.85 },
  ],
  waterPuddles: [
    { gx: 10, gz: 1, radius: 1.15 },
    { gx: 14, gz: 1, radius: 1.2 },
    { gx: 15, gz: 9, radius: 1.35 },
    { gx: 18, gz: 9, radius: 1.35 },
    { gx: 16, gz: 11, radius: 1.4 },
    { gx: 19, gz: 11, radius: 1.35 },
    { gx: 20, gz: 8, radius: 1.15 },
    { gx: 6, gz: 10, radius: 1.1 },
  ],
  bloodSpots: [
    { gx: 15, gz: 5, s: 1.9, r: 0.5 },
    { gx: 8, gz: 5, s: 1.6, r: 1.4 },
    { gx: 19, gz: 5, s: 1.7, r: -0.6 },
    { gx: 11, gz: 11, s: 1.5, r: 2.0 },
  ],
  patrolWaypoints: [
    { x: 6, z: 5 }, { x: 10, z: 5 }, { x: 10, z: 1 }, { x: 15, z: 1 },
    { x: 19, z: 3 }, { x: 20, z: 5 }, { x: 20, z: 9 }, { x: 16, z: 11 },
    { x: 11, z: 11 }, { x: 6, z: 11 }, { x: 15, z: 6 },
  ],
  titleShowcase: { camX: 6, camZ: 5, lookX: 16, lookZ: 5, entX: 11, entZ: 5 },
};

export const FLOOR_CONFIGS: Record<FloorId, FloorConfig> = {
  floor3: FLOOR_3_CONFIG,
  floor2: FLOOR_2_CONFIG,
  floor1: FLOOR_1_CONFIG,
};

// Dynamic Live ES Module Bindings — updated atomically by setActiveFloor()!
export let ACTIVE_FLOOR: FloorConfig = FLOOR_3_CONFIG;
export let MAP_WIDTH = ACTIVE_FLOOR.width;
export let MAP_HEIGHT = ACTIVE_FLOOR.height;
export let RAW_MAP = ACTIVE_FLOOR.rawMap;
export let FUSE_BOX_GRID = ACTIVE_FLOOR.fuseBoxGrid;
export let FUSE_BOX_FACING = ACTIVE_FLOOR.fuseBoxFacing;
export let EXIT_GRID = ACTIVE_FLOOR.exitGrid;
export let EXIT_FACING = ACTIVE_FLOOR.exitFacing;
export let STAIR_UP_GRID = ACTIVE_FLOOR.stairUpGrid;
export let PLAYER_SPAWN_GRID = ACTIVE_FLOOR.playerSpawn;
export let ENTITY_SPAWN_GRID = ACTIVE_FLOOR.entitySpawn;
export let LOCKED_DOOR_GRID = ACTIVE_FLOOR.lockedDoorGrids[0];
export let LOCKED_DOOR_GRIDS = ACTIVE_FLOOR.lockedDoorGrids;
export let ROOM_ZONES = ACTIVE_FLOOR.rooms;
export let LOCKER_DEFS = ACTIVE_FLOOR.lockers;
export let WALL_SIGNS = ACTIVE_FLOOR.wallSigns;
export let PROPS = ACTIVE_FLOOR.props;
export let LAMP_SPECS = ACTIVE_FLOOR.lamps;
export let GLASS_PATCHES = ACTIVE_FLOOR.glassPatches;
export let WATER_PUDDLES = ACTIVE_FLOOR.waterPuddles;
export let PATROL_WAYPOINTS = ACTIVE_FLOOR.patrolWaypoints;

export function setActiveFloor(floorId: FloorId): FloorConfig {
  const cfg = FLOOR_CONFIGS[floorId] ?? FLOOR_3_CONFIG;
  ACTIVE_FLOOR = cfg;
  MAP_WIDTH = cfg.width;
  MAP_HEIGHT = cfg.height;
  RAW_MAP = cfg.rawMap;
  FUSE_BOX_GRID = cfg.fuseBoxGrid;
  FUSE_BOX_FACING = cfg.fuseBoxFacing;
  EXIT_GRID = cfg.exitGrid;
  EXIT_FACING = cfg.exitFacing;
  STAIR_UP_GRID = cfg.stairUpGrid;
  PLAYER_SPAWN_GRID = cfg.playerSpawn;
  ENTITY_SPAWN_GRID = cfg.entitySpawn;
  LOCKED_DOOR_GRID = cfg.lockedDoorGrids[0];
  LOCKED_DOOR_GRIDS = cfg.lockedDoorGrids;
  ROOM_ZONES = cfg.rooms;
  LOCKER_DEFS = cfg.lockers;
  WALL_SIGNS = cfg.wallSigns;
  PROPS = cfg.props;
  LAMP_SPECS = cfg.lamps;
  GLASS_PATCHES = cfg.glassPatches;
  WATER_PUDDLES = cfg.waterPuddles;
  PATROL_WAYPOINTS = cfg.patrolWaypoints;
  return cfg;
}

export interface DoorDef {
  id: string;
  x: number;
  z: number;
  orientation: 'H' | 'V';
  locked: boolean;
}

export function extractDoors(): DoorDef[] {
  const doors: DoorDef[] = [];
  for (let z = 0; z < MAP_HEIGHT; z++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const ch = RAW_MAP[z][x];
      if (ch === 'D' || ch === 'L') {
        const leftWall = x > 0 && RAW_MAP[z][x - 1] === '#';
        const rightWall = x < MAP_WIDTH - 1 && RAW_MAP[z][x + 1] === '#';
        const orientation: 'H' | 'V' = leftWall && rightWall ? 'H' : 'V';
        doors.push({
          id: `${ACTIVE_FLOOR.id}_door_${x}_${z}`,
          x,
          z,
          orientation,
          locked: ch === 'L',
        });
      }
    }
  }
  return doors;
}

export function gridToWorld(gx: number, gz: number): { x: number; z: number } {
  return {
    x: (gx - (MAP_WIDTH - 1) / 2) * TILE_SIZE,
    z: (gz - (MAP_HEIGHT - 1) / 2) * TILE_SIZE,
  };
}

export function worldToGrid(wx: number, wz: number): GridPoint {
  return {
    x: Math.round(wx / TILE_SIZE + (MAP_WIDTH - 1) / 2),
    z: Math.round(wz / TILE_SIZE + (MAP_HEIGHT - 1) / 2),
  };
}

export function isWallTile(gx: number, gz: number): boolean {
  if (gx < 0 || gx >= MAP_WIDTH || gz < 0 || gz >= MAP_HEIGHT) return true;
  const ch = RAW_MAP[gz][gx];
  return ch === '#' || ch === 'E';
}

export function getRoomAt(gx: number, gz: number): RoomZone | null {
  for (const r of ROOM_ZONES) {
    if (gx >= r.minX && gx <= r.maxX && gz >= r.minZ && gz <= r.maxZ) {
      return r;
    }
  }
  return null;
}

export function getRoomNameAt(gx: number, gz: number): string {
  const r = getRoomAt(gx, gz);
  if (r) return r.name;
  if (ACTIVE_FLOOR.id === 'floor1') {
    return 'Basement B1: Utilitas & Pembuangan';
  }
  if (ACTIVE_FLOOR.id === 'floor2') {
    if (gz === 5) return 'Lorong Utama Panjang';
    return 'Bangsal Lantai 2';
  }
  if (gz <= 2 && gx >= 6 && gx <= 18) return 'Koridor Melingkar Utara';
  if (gz >= 12 && gx >= 6 && gx <= 18) return 'Koridor Melingkar Selatan';
  if (gx === 6) return 'Koridor Melingkar Barat';
  if (gx === 18) return 'Koridor Melingkar Timur';
  return 'Laboratorium Riset Lantai 3';
}

export type DoorBlockQuery = (gx: number, gz: number) => 'open' | 'closed' | 'locked';

export function findPathAStar(
  start: GridPoint,
  goal: GridPoint,
  doorQuery: DoorBlockQuery,
  canOpenDoors = true,
  maxIterations = 650
): GridPoint[] {
  const sx = Math.max(1, Math.min(MAP_WIDTH - 2, start.x));
  const sz = Math.max(1, Math.min(MAP_HEIGHT - 2, start.z));
  const gx = Math.max(1, Math.min(MAP_WIDTH - 2, goal.x));
  const gz = Math.max(1, Math.min(MAP_HEIGHT - 2, goal.z));

  if (sx === gx && sz === gz) return [{ x: gx, z: gz }];
  if (isWallTile(gx, gz)) return [];

  const key = (x: number, z: number) => z * MAP_WIDTH + x;
  const gScore = new Float32Array(MAP_WIDTH * MAP_HEIGHT).fill(Infinity);
  const fScore = new Float32Array(MAP_WIDTH * MAP_HEIGHT).fill(Infinity);
  const cameFrom = new Int32Array(MAP_WIDTH * MAP_HEIGHT).fill(-1);
  const closed = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);

  const open: number[] = [];
  const startKey = key(sx, sz);
  const goalKey = key(gx, gz);

  gScore[startKey] = 0;
  fScore[startKey] = Math.abs(gx - sx) + Math.abs(gz - sz);
  open.push(startKey);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let iter = 0;
  let bestFallback = startKey;
  let bestFallbackH = fScore[startKey];

  while (open.length > 0 && iter < maxIterations) {
    iter++;
    let bestIdx = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }
    const current = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();

    if (current === goalKey) {
      return reconstructPath(cameFrom, current, startKey);
    }

    if (closed[current]) continue;
    closed[current] = 1;

    const cx = current % MAP_WIDTH;
    const cz = (current - cx) / MAP_WIDTH;

    const curH = Math.abs(gx - cx) + Math.abs(gz - cz);
    if (curH < bestFallbackH) {
      bestFallbackH = curH;
      bestFallback = current;
    }

    for (let d = 0; d < 4; d++) {
      const nx = cx + dirs[d][0];
      const nz = cz + dirs[d][1];
      if (isWallTile(nx, nz)) continue;
      const nk = key(nx, nz);
      if (closed[nk]) continue;

      const doorState = doorQuery(nx, nz);
      if (doorState === 'locked') continue;
      if (doorState === 'closed' && !canOpenDoors) continue;

      const stepCost = doorState === 'closed' ? 2.1 : 1.0;
      const tentativeG = gScore[current] + stepCost;
      if (tentativeG < gScore[nk]) {
        cameFrom[nk] = current;
        gScore[nk] = tentativeG;
        fScore[nk] = tentativeG + Math.abs(gx - nx) + Math.abs(gz - nz);
        if (!open.includes(nk)) {
          open.push(nk);
        }
      }
    }
  }

  if (bestFallback !== startKey) {
    return reconstructPath(cameFrom, bestFallback, startKey);
  }
  return [];
}

function reconstructPath(cameFrom: Int32Array, endKey: number, startKey: number): GridPoint[] {
  const path: GridPoint[] = [];
  let cur = endKey;
  while (cur !== -1 && cur !== startKey) {
    const x = cur % MAP_WIDTH;
    const z = (cur - x) / MAP_WIDTH;
    path.push({ x, z });
    cur = cameFrom[cur];
  }
  path.reverse();
  return path;
}

export function hasLineOfSight(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  doorQuery: DoorBlockQuery
): { clear: boolean; wallHits: number } {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.25) return { clear: true, wallHits: 0 };

  const step = 0.32;
  const steps = Math.ceil(dist / step);
  let lastKey = -1;
  let wallHits = 0;

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const wx = x0 + dx * t;
    const wz = z0 + dz * t;
    const g = worldToGrid(wx, wz);
    const k = g.z * MAP_WIDTH + g.x;
    if (k === lastKey) continue;
    lastKey = k;

    if (isWallTile(g.x, g.z)) {
      wallHits++;
    } else {
      const ds = doorQuery(g.x, g.z);
      if (ds === 'closed' || ds === 'locked') {
        wallHits++;
      }
    }
  }

  return { clear: wallHits === 0, wallHits };
}

export function computeReachableSet(start: GridPoint, allowLocked: boolean): Set<string> {
  const visited = new Set<string>();
  const q: GridPoint[] = [start];
  visited.add(`${start.x},${start.z}`);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (q.length > 0) {
    const cur = q.shift()!;
    for (const [dx, dz] of dirs) {
      const nx = cur.x + dx;
      const nz = cur.z + dz;
      const k = `${nx},${nz}`;
      if (visited.has(k) || isWallTile(nx, nz)) continue;
      if (!allowLocked && RAW_MAP[nz][nx] === 'L') continue;
      visited.add(k);
      q.push({ x: nx, z: nz });
    }
  }
  return visited;
}

export interface SpawnedItemDef {
  id: string;
  kind: 'fuse' | 'doctor_key' | 'battery' | 'bottle' | 'medkit' | 'note';
  gx: number;
  gz: number;
  offsetX: number;
  offsetZ: number;
  y: number;
  roomName: string;
  note?: LoreNote;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateRunItems(difficulty: Difficulty): {
  items: SpawnedItemDef[];
  keyRoomName: string;
  totalNotes: number;
} {
  if (ACTIVE_FLOOR.id === 'floor1') {
    return generateFloor1Items(difficulty);
  }
  if (ACTIVE_FLOOR.id === 'floor2') {
    return generateFloor2Items(difficulty);
  }
  return generateFloor3Items(difficulty);
}

function generateFloor3Items(difficulty: Difficulty): {
  items: SpawnedItemDef[];
  keyRoomName: string;
  totalNotes: number;
} {
  const unlockedReachable = computeReachableSet(PLAYER_SPAWN_GRID, false);
  const usedCoords = new Set<string>();
  const reserve = (gx: number, gz: number) => usedCoords.add(`${gx},${gz}`);

  for (const lk of LOCKER_DEFS) reserve(lk.x, lk.z);
  reserve(PLAYER_SPAWN_GRID.x, PLAYER_SPAWN_GRID.z);
  reserve(FUSE_BOX_GRID.x, FUSE_BOX_GRID.z);

  const items: SpawnedItemDef[] = [];

  const controlFuseSpot = pickRandom([
    { gx: 21, gz: 11, ox: 0.1, oz: 0, y: 0.88 },
    { gx: 22, gz: 12, ox: -0.1, oz: 0, y: 0.88 },
  ]);
  reserve(controlFuseSpot.gx, controlFuseSpot.gz);
  items.push({
    id: 'f3_fuse_control',
    kind: 'fuse',
    gx: controlFuseSpot.gx,
    gz: controlFuseSpot.gz,
    offsetX: controlFuseSpot.ox,
    offsetZ: controlFuseSpot.oz,
    y: controlFuseSpot.y,
    roomName: 'Ruang Kontrol',
  });

  const fuseWings: { gx: number; gz: number; y: number }[][] = [
    [{ gx: 10, gz: 7, y: 0.88 }, { gx: 14, gz: 7, y: 0.88 }, { gx: 12, gz: 6, y: 0.88 }],
    [{ gx: 3, gz: 3, y: 0.88 }, { gx: 2, gz: 5, y: 0.88 }, { gx: 3, gz: 11, y: 0.88 }],
    [{ gx: 21, gz: 2, y: 0.88 }, { gx: 22, gz: 3, y: 0.88 }],
  ];

  fuseWings.forEach((candidates, idx) => {
    const valid = candidates.filter(
      (c) => unlockedReachable.has(`${c.gx},${c.gz}`) && !usedCoords.has(`${c.gx},${c.gz}`)
    );
    const pick = pickRandom(valid);
    reserve(pick.gx, pick.gz);
    items.push({
      id: `f3_fuse_${idx + 1}`,
      kind: 'fuse',
      gx: pick.gx,
      gz: pick.gz,
      offsetX: 0,
      offsetZ: 0,
      y: pick.y,
      roomName: getRoomNameAt(pick.gx, pick.gz),
    });
  });

  const keyCandidates = shuffle([
    { gx: 4, gz: 4, y: 0.88 },
    { gx: 2, gz: 3, y: 0.88 },
    { gx: 2, gz: 9, y: 0.88 },
    { gx: 4, gz: 12, y: 0.88 },
    { gx: 20, gz: 2, y: 0.88 },
  ]).filter((c) => unlockedReachable.has(`${c.gx},${c.gz}`) && !usedCoords.has(`${c.gx},${c.gz}`));

  const keySpot = keyCandidates[0];
  reserve(keySpot.gx, keySpot.gz);
  const keyRoomName = getRoomNameAt(keySpot.gx, keySpot.gz);
  items.push({
    id: 'f3_key_control',
    kind: 'doctor_key',
    gx: keySpot.gx,
    gz: keySpot.gz,
    offsetX: 0.08,
    offsetZ: -0.05,
    y: keySpot.y,
    roomName: keyRoomName,
  });

  const batteryCount = difficulty === 'normal' ? 5 : 4;
  const batteryPool = shuffle([
    { gx: 14, gz: 13, y: 0.16 }, { gx: 2, gz: 4, y: 0.16 }, { gx: 4, gz: 10, y: 0.16 },
    { gx: 22, gz: 4, y: 0.16 }, { gx: 11, gz: 9, y: 0.16 }, { gx: 16, gz: 2, y: 0.16 },
    { gx: 21, gz: 12, y: 0.16 },
  ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));

  for (let i = 0; i < Math.min(batteryCount, batteryPool.length); i++) {
    const b = batteryPool[i];
    reserve(b.gx, b.gz);
    items.push({
      id: `f3_bat_${i}`,
      kind: 'battery',
      gx: b.gx,
      gz: b.gz,
      offsetX: (Math.random() - 0.5) * 0.4,
      offsetZ: (Math.random() - 0.5) * 0.4,
      y: b.y,
      roomName: getRoomNameAt(b.gx, b.gz),
    });
  }

  const bottlePool = shuffle([
    { gx: 10, gz: 13 }, { gx: 7, gz: 12 }, { gx: 4, gz: 2 },
    { gx: 2, gz: 11 }, { gx: 13, gz: 6 }, { gx: 20, gz: 4 }, { gx: 17, gz: 1 },
  ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));

  for (let i = 0; i < Math.min(6, bottlePool.length); i++) {
    const bt = bottlePool[i];
    reserve(bt.gx, bt.gz);
    items.push({
      id: `f3_bot_${i}`,
      kind: 'bottle',
      gx: bt.gx,
      gz: bt.gz,
      offsetX: (Math.random() - 0.5) * 0.35,
      offsetZ: (Math.random() - 0.5) * 0.35,
      y: 0.18,
      roomName: getRoomNameAt(bt.gx, bt.gz),
    });
  }

  if (difficulty === 'normal') {
    const medCandidates = shuffle([
      { gx: 4, gz: 8 }, { gx: 15, gz: 7 }, { gx: 20, gz: 12 },
    ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));
    if (medCandidates.length > 0) {
      const m = medCandidates[0];
      reserve(m.gx, m.gz);
      items.push({
        id: 'f3_medkit_1',
        kind: 'medkit',
        gx: m.gx,
        gz: m.gz,
        offsetX: 0,
        offsetZ: 0,
        y: 0.18,
        roomName: getRoomNameAt(m.gx, m.gz),
      });
    }
  }

  const notesData: { spot: { gx: number; gz: number; y: number }; note: LoreNote }[] = [
    {
      spot: { gx: 13, gz: 12, y: 0.88 },
      note: {
        id: 'note_l3_start',
        code: 'LAB-L3 // EVAKUASI',
        title: 'KARANTINA LABORATORIUM LANTAI 3',
        date: '14 November 1998 — 02:10 WIB',
        author: 'dr. Hendra Wijaya (Kepala Riset)',
        body: [
          'Tabung spesimen di Ruang Utama pecah saat pemadaman listrik. Tirai baja Tangga Turun menuju Lantai 2 otomatis mengunci.',
          'Pasang 4 Sekering Daya ke Panel Tangga di Koridor Timur, lalu tarik tuas darurat untuk membuka akses menuruni tangga ke Lantai 2.',
        ],
        highlight: 'TIPS: Tekan [TAB] untuk melihat Denah Lantai 3.',
      },
    },
    {
      spot: { gx: 3, gz: 2, y: 0.88 },
      note: {
        id: 'note_key_clue',
        code: 'LOG-SERVER // L3-KONTROL',
        title: 'KARTU AKSES RUANG KONTROL',
        date: '14 November 1998 — 01:45 WIB',
        author: 'Teknisi A. Pratama',
        body: [
          'Satu sekering cadangan disimpan di dalam Ruang Kontrol di sudut tenggara. Pintu magnetiknya hanya bisa dibuka dengan Kartu Akses Lab L3.',
          `Berdasarkan log terakhir, kartu akses tertinggal di ${keyRoomName}.`,
        ],
        highlight: `PETUNJUK: Kartu Akses Lab L3 berada di ${keyRoomName.toUpperCase()}.`,
      },
    },
    {
      spot: { gx: 11, gz: 6, y: 0.88 },
      note: {
        id: 'note_chamber',
        code: 'SPESIMEN-09 // RUANG UTAMA',
        title: 'KEGAGALAN TABUNG CRYO',
        date: '13 November 1998 — 23:58 WIB',
        author: 'dr. Clara Santoso',
        body: [
          'Cahaya biru dari tabung spesimen di Ruang Utama tidak lagi menahannya. Gunakan 4 pintu Ruang Utama dan Koridor Melingkar untuk mengecohnya.',
        ],
        highlight: 'TIPS: Lempar botol kaca [G / Klik Kanan] untuk mengalihkan Entitas 09.',
      },
    },
    {
      spot: { gx: 22, gz: 11, y: 0.88 },
      note: {
        id: 'note_control',
        code: 'OVERRIDE // TANGGA TURUN',
        title: 'PERINGATAN SIRENE TANGGA',
        date: '14 November 1998 — 02:25 WIB',
        author: 'Kepala Keamanan — H. Pranoto',
        body: [
          'Begitu sekering keempat dipasang di Panel Timur dan tuas ditarik, sirene evakuasi Lantai 3 akan meraung keras.',
          'Saat tirai baja terbuka, langsung lari menuruni Tangga Turun menuju Lantai 2 (Bangsal Rumah Sakit)!',
        ],
        highlight: 'PERINGATAN: Menarik tuas daya memicu perburuan terakhir Lantai 3!',
      },
    },
  ];

  notesData.forEach(({ spot, note }) => {
    items.push({
      id: note.id,
      kind: 'note',
      gx: spot.gx,
      gz: spot.gz,
      offsetX: 0.2,
      offsetZ: -0.12,
      y: spot.y,
      roomName: getRoomNameAt(spot.gx, spot.gz),
      note,
    });
  });

  return { items, keyRoomName, totalNotes: notesData.length };
}

function generateFloor2Items(difficulty: Difficulty): {
  items: SpawnedItemDef[];
  keyRoomName: string;
  totalNotes: number;
} {
  const unlockedReachable = computeReachableSet(PLAYER_SPAWN_GRID, false);
  const usedCoords = new Set<string>();
  const reserve = (gx: number, gz: number) => usedCoords.add(`${gx},${gz}`);

  for (const lk of LOCKER_DEFS) reserve(lk.x, lk.z);
  reserve(PLAYER_SPAWN_GRID.x, PLAYER_SPAWN_GRID.z);
  reserve(FUSE_BOX_GRID.x, FUSE_BOX_GRID.z);

  const items: SpawnedItemDef[] = [];

  // 1. Guaranteed fuse inside locked Ruang Isolasi (17..19, 1..3)
  const isoSpot = pickRandom([
    { gx: 18, gz: 2, ox: 0, oz: 0, y: 0.88 },
    { gx: 19, gz: 3, ox: -0.1, oz: 0, y: 0.88 },
  ]);
  reserve(isoSpot.gx, isoSpot.gz);
  items.push({
    id: 'f2_fuse_isolasi',
    kind: 'fuse',
    gx: isoSpot.gx,
    gz: isoSpot.gz,
    offsetX: isoSpot.ox,
    offsetZ: isoSpot.oz,
    y: isoSpot.y,
    roomName: 'Ruang Isolasi',
  });

  // 2. Remaining 3 fuses across West Wing / Nurse, Gurneys / Patient, East Wing
  const fuseWings: { gx: number; gz: number; y: number }[][] = [
    [{ gx: 7, gz: 3, y: 0.88 }, { gx: 7, gz: 8, y: 0.88 }], // Nurse / West Wing
    [{ gx: 10, gz: 2, y: 0.88 }, { gx: 17, gz: 9, y: 0.88 }], // Patient / Gurneys
    [{ gx: 22, gz: 2, y: 0.88 }, { gx: 22, gz: 8, y: 0.88 }], // East Wing N/S
  ];

  fuseWings.forEach((candidates, idx) => {
    const valid = candidates.filter(
      (c) => unlockedReachable.has(`${c.gx},${c.gz}`) && !usedCoords.has(`${c.gx},${c.gz}`)
    );
    const pick = pickRandom(valid);
    reserve(pick.gx, pick.gz);
    items.push({
      id: `f2_fuse_${idx + 1}`,
      kind: 'fuse',
      gx: pick.gx,
      gz: pick.gz,
      offsetX: 0,
      offsetZ: 0,
      y: pick.y,
      roomName: getRoomNameAt(pick.gx, pick.gz),
    });
  });

  // 3. Kartu Akses Bangsal L2 (unlocks Ruang Isolasi)
  const keyCandidates = shuffle([
    { gx: 6, gz: 2, y: 0.88 },  // Ruang Perawat
    { gx: 9, gz: 7, y: 0.88 },  // Sayap Barat
    { gx: 14, gz: 3, y: 0.88 }, // Loker Utara
    { gx: 19, gz: 9, y: 0.88 }, // Area Brankar
  ]).filter((c) => unlockedReachable.has(`${c.gx},${c.gz}`) && !usedCoords.has(`${c.gx},${c.gz}`));

  const keySpot = keyCandidates[0];
  reserve(keySpot.gx, keySpot.gz);
  const keyRoomName = getRoomNameAt(keySpot.gx, keySpot.gz);
  items.push({
    id: 'f2_key_isolasi',
    kind: 'doctor_key',
    gx: keySpot.gx,
    gz: keySpot.gz,
    offsetX: 0.08,
    offsetZ: -0.05,
    y: keySpot.y,
    roomName: keyRoomName,
  });

  // 4. Spare batteries
  const batteryCount = difficulty === 'normal' ? 5 : 4;
  const batteryPool = shuffle([
    { gx: 5, gz: 3, y: 0.16 }, { gx: 11, gz: 3, y: 0.16 }, { gx: 15, gz: 3, y: 0.16 },
    { gx: 8, gz: 7, y: 0.16 }, { gx: 12, gz: 7, y: 0.16 }, { gx: 21, gz: 3, y: 0.16 },
    { gx: 21, gz: 7, y: 0.16 },
  ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));

  for (let i = 0; i < Math.min(batteryCount, batteryPool.length); i++) {
    const b = batteryPool[i];
    reserve(b.gx, b.gz);
    items.push({
      id: `f2_bat_${i}`,
      kind: 'battery',
      gx: b.gx,
      gz: b.gz,
      offsetX: (Math.random() - 0.5) * 0.35,
      offsetZ: (Math.random() - 0.5) * 0.35,
      y: b.y,
      roomName: getRoomNameAt(b.gx, b.gz),
    });
  }

  // 5. Throwable bottles
  const bottlePool = shuffle([
    { gx: 6, gz: 7 }, { gx: 10, gz: 3 }, { gx: 14, gz: 2 },
    { gx: 16, gz: 7 }, { gx: 22, gz: 7 }, { gx: 13, gz: 5 },
  ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));

  for (let i = 0; i < Math.min(5, bottlePool.length); i++) {
    const bt = bottlePool[i];
    reserve(bt.gx, bt.gz);
    items.push({
      id: `f2_bot_${i}`,
      kind: 'bottle',
      gx: bt.gx,
      gz: bt.gz,
      offsetX: (Math.random() - 0.5) * 0.3,
      offsetZ: (Math.random() - 0.5) * 0.3,
      y: 0.18,
      roomName: getRoomNameAt(bt.gx, bt.gz),
    });
  }

  // 6. Medkit
  if (difficulty === 'normal') {
    const medCandidates = shuffle([
      { gx: 7, gz: 1 }, { gx: 17, gz: 3 }, { gx: 22, gz: 9 },
    ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));
    if (medCandidates.length > 0) {
      const m = medCandidates[0];
      reserve(m.gx, m.gz);
      items.push({
        id: 'f2_medkit_1',
        kind: 'medkit',
        gx: m.gx,
        gz: m.gz,
        offsetX: 0,
        offsetZ: 0,
        y: 0.18,
        roomName: getRoomNameAt(m.gx, m.gz),
      });
    }
  }

  // 7. Floor 2 Lore Notes
  const notesData: { spot: { gx: number; gz: number; y: number }; note: LoreNote }[] = [
    {
      spot: { gx: 6, gz: 3, y: 0.88 },
      note: {
        id: 'note_l2_nurse',
        code: 'BANGSAL-L2 // PIKET',
        title: 'LORONG PANJANG BANGSAL LANTAI 2',
        date: '14 November 1998 — 02:40 WIB',
        author: 'Sr. Ratna (Perawat Jaga)',
        body: [
          'Jika kau berhasil turun dari Lab Lantai 3: hati-hati di Lorong Utama Panjang! Tidak banyak belokan di sini — gunakan Ruang Loker Utara & Selatan untuk bersembunyi secepatnya saat ia melintas.',
          `Kartu Akses Ruang Isolasi terakhir kali dibawa ke ${keyRoomName}.`,
        ],
        highlight: `PETUNJUK: Kartu Akses Bangsal L2 berada di ${keyRoomName.toUpperCase()}.`,
      },
    },
    {
      spot: { gx: 18, gz: 3, y: 0.88 },
      note: {
        id: 'note_l2_isolasi',
        code: 'ISOLASI-L2 // BASEMENT',
        title: 'JALUR MENUJU BASEMENT (LANTAI 1)',
        date: '14 November 1998 — 03:05 WIB',
        author: 'Kepala Keamanan — H. Pranoto',
        body: [
          'Pasang 4 Sekering Daya di Panel ujung timur Lorong Utama untuk membuka tirai baja Tangga Turun menuju Lantai 1 (Basement).',
          'Begitu gerbang timur terbuka, langsung lari menuruni tangga sebelum Entitas 09 menyusulmu di lorong panjang!',
        ],
        highlight: 'TIPS: Manfaatkan pintu penghubung Sayap Barat ↔ Loker Selatan & Brankar ↔ Sayap Timur.',
      },
    },
  ];

  notesData.forEach(({ spot, note }) => {
    items.push({
      id: note.id,
      kind: 'note',
      gx: spot.gx,
      gz: spot.gz,
      offsetX: 0.15,
      offsetZ: -0.1,
      y: spot.y,
      roomName: getRoomNameAt(spot.gx, spot.gz),
      note,
    });
  });

  return { items, keyRoomName, totalNotes: notesData.length };
}

function generateFloor1Items(difficulty: Difficulty): {
  items: SpawnedItemDef[];
  keyRoomName: string;
  totalNotes: number;
} {
  const unlockedReachable = computeReachableSet(PLAYER_SPAWN_GRID, false);
  const usedCoords = new Set<string>();
  const reserve = (gx: number, gz: number) => usedCoords.add(`${gx},${gz}`);

  for (const lk of LOCKER_DEFS) reserve(lk.x, lk.z);
  reserve(PLAYER_SPAWN_GRID.x, PLAYER_SPAWN_GRID.z);
  reserve(FUSE_BOX_GRID.x, FUSE_BOX_GRID.z);

  const items: SpawnedItemDef[] = [];

  // 1. Guaranteed fuse inside locked Noisy Generator Room (13..17, 5..7)
  const genSpot = pickRandom([
    { gx: 15, gz: 5, ox: 0, oz: 0, y: 0.88 },
    { gx: 15, gz: 7, ox: 0, oz: 0, y: 0.88 },
  ]);
  reserve(genSpot.gx, genSpot.gz);
  items.push({
    id: 'f1_fuse_gen',
    kind: 'fuse',
    gx: genSpot.gx,
    gz: genSpot.gz,
    offsetX: genSpot.ox,
    offsetZ: genSpot.oz,
    y: genSpot.y,
    roomName: 'Ruang Generator Bising',
  });

  // 2. Remaining 3 fuses across Pipe Corridor, Dead Ends, and Water Puddles
  const fuseWings: { gx: number; gz: number; y: number }[][] = [
    [{ gx: 12, gz: 1, y: 0.88 }, { gx: 16, gz: 1, y: 0.88 }], // Leaking Pipe Corridor
    [{ gx: 6, gz: 11, y: 0.88 }, { gx: 10, gz: 11, y: 0.88 }], // Dead Ends
    [{ gx: 16, gz: 9, y: 0.88 }, { gx: 20, gz: 11, y: 0.88 }], // Water Puddles
  ];

  fuseWings.forEach((candidates, idx) => {
    const valid = candidates.filter(
      (c) => unlockedReachable.has(`${c.gx},${c.gz}`) && !usedCoords.has(`${c.gx},${c.gz}`)
    );
    const pick = pickRandom(valid);
    reserve(pick.gx, pick.gz);
    items.push({
      id: `f1_fuse_${idx + 1}`,
      kind: 'fuse',
      gx: pick.gx,
      gz: pick.gz,
      offsetX: 0,
      offsetZ: 0,
      y: pick.y,
      roomName: getRoomNameAt(pick.gx, pick.gz),
    });
  });

  // 3. Kartu Akses Utilitas B1 (unlocks Ruang Generator Bising)
  const keyCandidates = shuffle([
    { gx: 7, gz: 11, y: 0.88 },  // Dead End 1
    { gx: 11, gz: 11, y: 0.88 }, // Dead End 2
    { gx: 9, gz: 1, y: 0.88 },   // Pipe Corridor
    { gx: 15, gz: 11, y: 0.88 }, // Water Puddles
  ]).filter((c) => unlockedReachable.has(`${c.gx},${c.gz}`) && !usedCoords.has(`${c.gx},${c.gz}`));

  const keySpot = keyCandidates[0];
  reserve(keySpot.gx, keySpot.gz);
  const keyRoomName = getRoomNameAt(keySpot.gx, keySpot.gz);
  items.push({
    id: 'f1_key_gen',
    kind: 'doctor_key',
    gx: keySpot.gx,
    gz: keySpot.gz,
    offsetX: 0.08,
    offsetZ: -0.05,
    y: keySpot.y,
    roomName: keyRoomName,
  });

  // 4. Spare batteries
  const batteryCount = difficulty === 'normal' ? 5 : 4;
  const batteryPool = shuffle([
    { gx: 6, gz: 4, y: 0.16 }, { gx: 11, gz: 5, y: 0.16 }, { gx: 13, gz: 1, y: 0.16 },
    { gx: 5, gz: 9, y: 0.16 }, { gx: 18, gz: 11, y: 0.16 }, { gx: 20, gz: 3, y: 0.16 },
  ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));

  for (let i = 0; i < Math.min(batteryCount, batteryPool.length); i++) {
    const b = batteryPool[i];
    reserve(b.gx, b.gz);
    items.push({
      id: `f1_bat_${i}`,
      kind: 'battery',
      gx: b.gx,
      gz: b.gz,
      offsetX: (Math.random() - 0.5) * 0.35,
      offsetZ: (Math.random() - 0.5) * 0.35,
      y: b.y,
      roomName: getRoomNameAt(b.gx, b.gz),
    });
  }

  // 5. Throwable bottles
  const bottlePool = shuffle([
    { gx: 8, gz: 7 }, { gx: 11, gz: 1 }, { gx: 19, gz: 7 },
    { gx: 17, gz: 9 }, { gx: 7, gz: 9 },
  ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));

  for (let i = 0; i < Math.min(5, bottlePool.length); i++) {
    const bt = bottlePool[i];
    reserve(bt.gx, bt.gz);
    items.push({
      id: `f1_bot_${i}`,
      kind: 'bottle',
      gx: bt.gx,
      gz: bt.gz,
      offsetX: (Math.random() - 0.5) * 0.3,
      offsetZ: (Math.random() - 0.5) * 0.3,
      y: 0.18,
      roomName: getRoomNameAt(bt.gx, bt.gz),
    });
  }

  // 6. Medkit
  if (difficulty === 'normal') {
    const medCandidates = shuffle([
      { gx: 19, gz: 4 }, { gx: 10, gz: 3 }, { gx: 14, gz: 5 },
    ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));
    if (medCandidates.length > 0) {
      const m = medCandidates[0];
      reserve(m.gx, m.gz);
      items.push({
        id: 'f1_medkit_1',
        kind: 'medkit',
        gx: m.gx,
        gz: m.gz,
        offsetX: 0,
        offsetZ: 0,
        y: 0.18,
        roomName: getRoomNameAt(m.gx, m.gz),
      });
    }
  }

  // 7. Basement B1 Lore Notes
  const notesData: { spot: { gx: number; gz: number; y: number }; note: LoreNote }[] = [
    {
      spot: { gx: 6, gz: 5, y: 0.88 },
      note: {
        id: 'note_b1_entry',
        code: 'BASEMENT-B1 // KELUAR',
        title: 'PINTU KELUAR TERAKHIR THE QUINTILUM',
        date: '14 November 1998 — 03:20 WIB',
        author: 'Kepala Teknisi — Ir. Darmawan',
        body: [
          'Ini lantai terbawah gedung. Pintu Keluar Utama berada di ujung paling timur Basement, tepat di samping Panel Daya Utama.',
          'Waspadai Genangan Air di saluran selatan & Lorong Pipa Bocor — berjongkoklah [C] agar langkahmu tidak mencipratkan air yang menarik Entitas 09!',
          `Kartu Akses Ruang Generator Bising terakhir tertinggal di ${keyRoomName}.`,
        ],
        highlight: `PETUNJUK: Kartu Akses Utilitas B1 berada di ${keyRoomName.toUpperCase()}.`,
      },
    },
    {
      spot: { gx: 16, gz: 5, y: 0.88 },
      note: {
        id: 'note_b1_gen',
        code: 'GENSET-B1 // AKHIR',
        title: 'KABUR SEBELUM PINTU TERTUTUP',
        date: '14 November 1998 — 03:45 WIB',
        author: 'Kepala Keamanan — H. Pranoto',
        body: [
          'Setelah 4 sekering terpasang di Panel Daya Timur dan tuas ditarik, gerbang baja Pintu Keluar Utama akan terbuka penuh menuju luar gedung.',
          'Bertahanlah di sekitar Pilar Beton sampai gerbang terbuka, lalu lari keluar dari The Quintilum!',
        ],
        highlight: 'PERINGATAN: Ini tahap pelarian terakhir!',
      },
    },
  ];

  notesData.forEach(({ spot, note }) => {
    items.push({
      id: note.id,
      kind: 'note',
      gx: spot.gx,
      gz: spot.gz,
      offsetX: 0.15,
      offsetZ: -0.12,
      y: spot.y,
      roomName: getRoomNameAt(spot.gx, spot.gz),
      note,
    });
  });

  return { items, keyRoomName, totalNotes: notesData.length };
}
