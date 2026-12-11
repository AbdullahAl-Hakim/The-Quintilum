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
    | 'debris_pile'
    | 'stretcher'
    | 'safe'
    | 'server_console'
    | 'office_chair'
    | 'office_chair_fallen';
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
  serviceLiftGrid?: GridPoint | null;
  secretRackGrid?: GridPoint | null;
  secretGapGrid?: GridPoint | null;
  chemBreachGrid?: GridPoint | null;
  gasLeakZone?: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    centerX: number;
    centerZ: number;
  } | null;
  oneWayLatchDoor?: {
    x: number;
    z: number;
    unlockFromSide: 'E' | 'W' | 'N' | 'S';
    lockedHint: string;
  } | null;
  heavyBatteryGrid?: GridPoint | null;
  // Floor 2 Hospital Ward setpiece anchors
  archiveKeycardGrid?: GridPoint | null;
  archiveSafeGrid?: GridPoint | null;
  stunGunGrid?: GridPoint | null;
  heavyRotorGrid?: GridPoint | null;
  westDownStairGrid?: GridPoint | null;
  safeCodeSpots?: Array<{ index: number; gx: number; gz: number; roomLabel: string }>;
  // Floor 1 Basement setpiece anchors
  basementValveGrid?: GridPoint | null;
  generatorSlotGrid?: GridPoint | null;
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
 * FLOOR 3: RESEARCH LAB (LANTAI 3: LABORATORIUM RISET) — Compact Symmetrical Metroidvania Blueprint 27x13 Grid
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
  exitLabel: 'Tangga Utama (Lantai 2)',
  hasExitGate: false,
  width: 27,
  height: 13,
  rawMap: [
    '###########################', // 00
    '#####.................#####', // 01 Lorong Belakang Rahasia (5..21, 1) | Pipa Gas Bocor (12..16, 1)
    '########.###########.######', // 02 Celah Dinding Terbelah Pojok R. Server (8,2) | Pojok Gudang Kimia (20,2)
    '#####....#.........#....###', // 03 R. Server(5-8,3-5) | Koridor Utara(10-18,3) | Gudang Kimia(20-23,3-5)
    '#####....#.GGGGGGG.L....###', // 04 Dinding Kaca Utara(11-17,4) | Pintu Gudang Kimia L(19,4) Palang Dalam
    '#####....#.G.....G.#....###', // 05 Ruang Utama (12..16, 5..9)
    '#...###D##.G.....G.########', // 06 Tangga Utama(1..3,6..8) | Pintu R. Server D(7,6) | Dinding Selatan Kimia
    '#..........D.....D........#', // 07 Tangga(4,7) | Koridor Barat(5-10,7) | Main D(11,7)&D(17,7) | Koridor Timur(18-25,7) | Lift(25,7)
    '#...###L##.G.....G.##D#####', // 08 Pintu R. Kontrol L(7,8) | Pintu Bilik Dekontaminasi D(21,8)
    '#####....#.G.....G.#....###', // 09 R. Kontrol(5-8,9-11) | Bilik Dekontaminasi(20-23,9-11) — Dinding Kiri Tertutup
    '#####....#.GGGGGGG.#....###', // 10 Dinding Kaca Selatan (11..17, 10)
    '#####....#.........#....###', // 11 Koridor Perimeter Selatan (10..18, 11)
    '###########################', // 12
  ],
  fuseBoxGrid: { x: 5, z: 7 },
  fuseBoxFacing: 'S',
  exitGrid: { x: 4, z: 7 },
  exitFacing: 'E',
  stairUpGrid: null,
  serviceLiftGrid: { x: 25, z: 7 },
  secretRackGrid: { x: 8, z: 3 },
  secretGapGrid: { x: 8, z: 2 },
  chemBreachGrid: { x: 20, z: 2 },
  gasLeakZone: { minX: 12, maxX: 16, minZ: 1, maxZ: 1, centerX: 14, centerZ: 1 },
  oneWayLatchDoor: {
    x: 19,
    z: 4,
    unlockFromSide: 'E',
    lockedHint: 'Terkunci palang dari dalam. Terdengar desisan pipa dari balik dinding utara...',
  },
  heavyBatteryGrid: { x: 22, z: 4 },
  archiveKeycardGrid: { x: 14, z: 6 }, // Kartu Akses Ruang Arsip L2 ada di Main Chamber L3!
  playerSpawn: { x: 14, z: 8 },
  playerSpawnYaw: 0,
  entitySpawn: { x: 14, z: 3 },
  lockedDoorGrids: [{ x: 7, z: 8 }],
  rooms: [
    { id: 'main_chamber', name: 'Ruang Utama (Main Chamber)', shortName: 'RUANG UTAMA', minX: 12, maxX: 16, minZ: 5, maxZ: 9, lightColor: 0x5be7f5, lightIntensity: 1.0 },
    { id: 'server_room', name: 'Ruang Server', shortName: 'R. SERVER', minX: 5, maxX: 8, minZ: 3, maxZ: 5, lightColor: 0x62b4d9, lightIntensity: 0.85 },
    { id: 'control_room', name: 'Ruang Kontrol', shortName: 'R. KONTROL', minX: 5, maxX: 8, minZ: 9, maxZ: 11, lightColor: 0xe6885c, lightIntensity: 0.92, isLocked: true },
    { id: 'chem_east', name: 'Gudang Kimia', shortName: 'GUDANG KIMIA', minX: 20, maxX: 23, minZ: 3, maxZ: 5, lightColor: 0x8ad99e, lightIntensity: 0.86 },
    { id: 'decon_east', name: 'Bilik Dekontaminasi', shortName: 'DEKONTAMINASI', minX: 20, maxX: 23, minZ: 9, maxZ: 11, lightColor: 0x8fd6cc, lightIntensity: 0.88 },
    { id: 'stairs_down', name: 'Tangga Utama (Lantai 2)', shortName: 'TANGGA ↓', minX: 1, maxX: 3, minZ: 6, maxZ: 8, lightColor: 0x7cd4c2, lightIntensity: 0.95 },
    { id: 'service_lift', name: 'Lift Barang (Dumbwaiter)', shortName: 'LIFT BARANG', minX: 24, maxX: 25, minZ: 7, maxZ: 7, lightColor: 0xb589f2, lightIntensity: 0.92 },
    { id: 'secret_passage', name: 'Lorong Servis Utara', shortName: 'JALUR SERVIS', minX: 5, maxX: 21, minZ: 1, maxZ: 1, lightColor: 0x7da87c, lightIntensity: 0.65 },
  ],
  lockers: [
    { id: 'L01', x: 10, z: 3, facing: 'S', roomId: 'perimeter' },
    { id: 'L02', x: 18, z: 3, facing: 'S', roomId: 'perimeter' },
    { id: 'L03', x: 10, z: 11, facing: 'N', roomId: 'perimeter' },
    { id: 'L04', x: 18, z: 11, facing: 'N', roomId: 'perimeter' },
    { id: 'L05', x: 6, z: 5, facing: 'N', roomId: 'server_room' },
    { id: 'L06', x: 23, z: 3, facing: 'W', roomId: 'chem_east' },
    { id: 'L07', x: 23, z: 5, facing: 'W', roomId: 'chem_east' },
    { id: 'L08', x: 5, z: 11, facing: 'E', roomId: 'control_room' },
    { id: 'L09', x: 20, z: 11, facing: 'E', roomId: 'decon_east' },
    { id: 'L10', x: 23, z: 11, facing: 'W', roomId: 'decon_east' },
  ],
  wallSigns: [
    { gx: 7, gz: 7, facing: 'S', title: '↑ RUANG SERVER', subtitle: 'DATA & JARINGAN', style: 'clinical', height: 2.25 },
    { gx: 7, gz: 7, facing: 'N', title: '↓ RUANG KONTROL', subtitle: 'TERKUNCI • KODE / KARTU L3', style: 'warning', height: 2.25 },
    { gx: 6, gz: 7, facing: 'S', title: '← TANGGA UTAMA', subtitle: 'AKSES TURUN KE LANTAI 2', style: 'exit', height: 2.25 },
    { gx: 18, gz: 4, facing: 'W', title: 'GUDANG KIMIA →', subtitle: 'PALANG PENGAMAN DALAM', style: 'warning', height: 2.25 },
    { gx: 21, gz: 7, facing: 'N', title: '↓ BILIK DEKONTAMINASI', subtitle: 'STERILISASI & PERLINDUNGAN', style: 'clinical', height: 2.25 },
    { gx: 23, gz: 7, facing: 'S', title: 'LIFT BARANG →', subtitle: 'ANGKUTAN BEBAN BERAT', style: 'warning', height: 2.25 },
    { gx: 14, gz: 11, facing: 'N', title: 'KORIDOR PERIMETER', subtitle: 'SEKTOR LAB LANTAI 3', style: 'clinical', height: 2.25 },
  ],
  props: [
    // Wake-Up Bed in Main Chamber South (right behind playerSpawn 14,8!)
    { kind: 'bed', gx: 14, gz: 9, offsetX: 0, offsetZ: 0.1, rotY: Math.PI, collides: true, radius: 0.72 },
    // Main Chamber (12..16, 5..9) — Specimen Tanks, Lab Bench, Terminals
    { kind: 'cryo_tank', gx: 12, gz: 5, offsetX: 0, offsetZ: 0, rotY: 0, collides: true, radius: 0.62 },
    { kind: 'cryo_tank', gx: 16, gz: 5, offsetX: 0, offsetZ: 0, rotY: 0, collides: true, radius: 0.62 },
    { kind: 'cryo_tank', gx: 12, gz: 9, offsetX: 0, offsetZ: 0, rotY: 0, collides: true, radius: 0.62 },
    { kind: 'cryo_tank', gx: 16, gz: 9, offsetX: 0, offsetZ: 0, rotY: 0, collides: true, radius: 0.62 },
    { kind: 'operating_table', gx: 14, gz: 7, offsetX: 0, offsetZ: 0, rotY: Math.PI / 2, collides: true, radius: 0.75 },
    { kind: 'crt_desk', gx: 14, gz: 5, offsetX: 0, offsetZ: -0.25, rotY: 0, collides: true, radius: 0.65 },
    { kind: 'bp_monitor', gx: 13, gz: 7, offsetX: -0.3, offsetZ: -0.4, rotY: 0.5, collides: true, radius: 0.34 },
    { kind: 'oxygen_trolley', gx: 15, gz: 7, offsetX: 0.35, offsetZ: 0.4, rotY: -0.6, collides: true, radius: 0.3 },
    // Ruang Server (5..8, 3..5) — Widened & shoulder-to-shoulder Left & Right walls ONLY (corner (8,3) is movable rack!)
    { kind: 'server_rack', gx: 5, gz: 3, offsetX: -1.8, offsetZ: -1.55, rotY: Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 5, gz: 3, offsetX: -1.8, offsetZ: 0.32, rotY: Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 5, gz: 4, offsetX: -1.8, offsetZ: -0.80, rotY: Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 5, gz: 4, offsetX: -1.8, offsetZ: 1.08, rotY: Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 5, gz: 5, offsetX: -1.8, offsetZ: -0.04, rotY: Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 5, gz: 5, offsetX: -1.8, offsetZ: 1.82, rotY: Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 8, gz: 3, offsetX: 1.8, offsetZ: 0.45, rotY: -Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 8, gz: 4, offsetX: 1.8, offsetZ: -0.68, rotY: -Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 8, gz: 4, offsetX: 1.8, offsetZ: 1.18, rotY: -Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 8, gz: 5, offsetX: 1.8, offsetZ: 0.05, rotY: -Math.PI / 2, collides: true, radius: 0.78 },
    { kind: 'server_rack', gx: 8, gz: 5, offsetX: 1.8, offsetZ: 1.88, rotY: -Math.PI / 2, collides: true, radius: 0.78 },
    // 2x 3-Drawer Operator Desks with 1987 CRT Server Computers along North Wall of Ruang Server!
    { kind: 'server_console', gx: 6, gz: 3, offsetX: -0.15, offsetZ: -1.75, rotY: 0, collides: true, radius: 0.72 },
    { kind: 'server_console', gx: 7, gz: 3, offsetX: -0.95, offsetZ: -1.75, rotY: 0, collides: true, radius: 0.72 },
    // Scattered GLB office chairs (some standing askew/off-desk, some knocked over on the floor!)
    { kind: 'office_chair', gx: 6, gz: 3, offsetX: -0.55, offsetZ: -0.35, rotY: 2.45, collides: true, radius: 0.36 },
    { kind: 'office_chair_fallen', gx: 7, gz: 3, offsetX: -0.55, offsetZ: -0.15, rotY: 0.85, collides: true, radius: 0.38 },
    { kind: 'office_chair', gx: 6, gz: 4, offsetX: -0.75, offsetZ: 0.55, rotY: -0.95, collides: true, radius: 0.36 },
    { kind: 'office_chair_fallen', gx: 7, gz: 4, offsetX: 0.15, offsetZ: 0.75, rotY: 2.1, collides: true, radius: 0.38 },
    // Subtle overhead utility pipes along North Perimeter Corridor (visual leading line: Server -> Gudang Kimia!)
    { kind: 'leaking_pipe', gx: 11, gz: 3, offsetX: 0, offsetZ: -0.7, rotY: 0, collides: false },
    { kind: 'leaking_pipe', gx: 14, gz: 3, offsetX: 0, offsetZ: -0.7, rotY: 0, collides: false },
    { kind: 'leaking_pipe', gx: 17, gz: 3, offsetX: 0, offsetZ: -0.7, rotY: 0, collides: false },
    // Gudang Kimia (20..23, 3..5) — Corner (20,2) is split wall breach!
    { kind: 'chem_shelf', gx: 21, gz: 3, offsetX: 0, offsetZ: -0.6, rotY: 0, collides: true, radius: 0.55 },
    { kind: 'chem_shelf', gx: 22, gz: 3, offsetX: 0, offsetZ: -0.6, rotY: 0, collides: true, radius: 0.55 },
    { kind: 'glb_desk', gx: 22, gz: 5, offsetX: 0, offsetZ: 0.5, rotY: Math.PI, collides: true, radius: 0.62 },
    { kind: 'glb_file_cabinet', gx: 20, gz: 5, offsetX: 0, offsetZ: 0.65, rotY: Math.PI, collides: true, radius: 0.56 },
    // Bilik Dekontaminasi (20..23, 9..11) — Sealed West wall, entry from North D(21,8)
    { kind: 'decon_arch', gx: 21, gz: 9, offsetX: 0, offsetZ: -0.35, rotY: 0, collides: false },
    { kind: 'chem_shelf', gx: 20, gz: 10, offsetX: -0.58, offsetZ: 0, rotY: Math.PI / 2, collides: true, radius: 0.52 },
    { kind: 'chem_shelf', gx: 23, gz: 10, offsetX: 0.58, offsetZ: 0, rotY: -Math.PI / 2, collides: true, radius: 0.52 },
    { kind: 'cart', gx: 22, gz: 11, offsetX: 0, offsetZ: 0, rotY: 0.35, collides: true, radius: 0.42 },
    // Ruang Kontrol (5..8, 9..11)
    { kind: 'crt_desk', gx: 5, gz: 9, offsetX: 0, offsetZ: -0.5, rotY: 0, collides: true, radius: 0.68 },
    { kind: 'crt_desk', gx: 8, gz: 9, offsetX: 0, offsetZ: -0.5, rotY: 0, collides: true, radius: 0.68 },
    { kind: 'safe', gx: 6, gz: 11, offsetX: 0, offsetZ: 0.55, rotY: Math.PI, collides: true, radius: 0.5 },
    { kind: 'glb_desk_corner', gx: 8, gz: 11, offsetX: 0, offsetZ: 0.4, rotY: Math.PI, collides: true, radius: 0.65 },
  ],
  lamps: [
    { gx: 13, gz: 6, color: 0x4de2f2, intensity: 1.85, hasLight: true },
    { gx: 15, gz: 6, color: 0x4de2f2, intensity: 1.85, hasLight: true },
    { gx: 14, gz: 8, color: 0x62ecf7, intensity: 1.75, hasLight: true },
    { gx: 12, gz: 3, color: 0x8fd6cc, intensity: 1.45, hasLight: true, alarmRed: true },
    { gx: 16, gz: 3, color: 0x8fd6cc, intensity: 1.45, hasLight: true, alarmRed: true },
    { gx: 12, gz: 11, color: 0x9de0d4, intensity: 1.45, hasLight: true, alarmRed: true },
    { gx: 16, gz: 11, color: 0x9de0d4, intensity: 1.45, hasLight: true, alarmRed: true },
    { gx: 10, gz: 7, color: 0x94b8c4, intensity: 1.4, hasLight: true, alarmRed: true },
    { gx: 18, gz: 7, color: 0x94b8c4, intensity: 1.4, hasLight: true, alarmRed: true },
    { gx: 6, gz: 7, color: 0xd9924c, intensity: 1.65, hasLight: true, alarmRed: true },
    { gx: 22, gz: 7, color: 0xb589f2, intensity: 1.6, hasLight: true, alarmRed: true },
    { gx: 7, gz: 4, color: 0x5aaad6, intensity: 1.5, hasLight: true },
    { gx: 21, gz: 4, color: 0x7ed49b, intensity: 1.5, hasLight: true },
    { gx: 7, gz: 10, color: 0xe87a54, intensity: 1.55, hasLight: true },
    { gx: 21, gz: 10, color: 0x8fd6cc, intensity: 1.45, hasLight: true },
    { gx: 14, gz: 1, color: 0x84d957, intensity: 1.35, hasLight: true },
  ],
  glassPatches: [
    { gx: 10, gz: 5, radius: 0.85 },
    { gx: 18, gz: 5, radius: 0.85 },
    { gx: 10, gz: 9, radius: 0.85 },
    { gx: 18, gz: 9, radius: 0.85 },
    { gx: 14, gz: 3, radius: 0.85 },
    { gx: 14, gz: 11, radius: 0.85 },
  ],
  waterPuddles: [],
  bloodSpots: [
    { gx: 14, gz: 7, s: 1.9, r: 0.4 },
    { gx: 10, gz: 7, s: 1.5, r: 1.2 },
    { gx: 18, gz: 7, s: 1.6, r: 2.1 },
    { gx: 7, gz: 10, s: 1.5, r: 1.8 },
  ],
  patrolWaypoints: [
    { x: 10, z: 3 }, { x: 14, z: 3 }, { x: 18, z: 3 },
    { x: 10, z: 7 }, { x: 18, z: 7 },
    { x: 10, z: 11 }, { x: 14, z: 11 }, { x: 18, z: 11 },
    { x: 7, z: 7 }, { x: 21, z: 7 },
    { x: 7, z: 4 }, { x: 7, z: 10 }, { x: 21, z: 10 },
    { x: 13, z: 7 }, { x: 15, z: 7 }, { x: 14, z: 6 }, { x: 14, z: 8 },
  ],
  titleShowcase: { camX: 10, camZ: 3, lookX: 18, lookZ: 3, entX: 14, entZ: 3 },
};

/**
 * FLOOR 2: HOSPITAL WARD (LANTAI 2: BANGSAL RUMAH SAKIT) — Redesigned 31x13 Elongated Corridor Blueprint
 */
export const FLOOR_2_CONFIG: FloorConfig = {
  id: 'floor2',
  floorNumber: 2,
  theme: 'clinical',
  title: 'LANTAI 2 — BANGSAL RUMAH SAKIT',
  subtitle: 'THE QUINTILUM • BANGSAL RAWAT INAP',
  nextFloorId: 'floor1',
  prevFloorId: 'floor3',
  keyLabel: 'Kartu Akses Ruang Arsip',
  lockedRoomLabel: 'Ruang Arsip',
  exitLabel: 'Tangga Utama (Lantai 3 / Basement)',
  hasExitGate: false,
  width: 31,
  height: 14,
  rawMap: [
    '###############################', // 00
    '####.....#....#....#.....######', // 01 Ruang Arsip(4-8)|Kamar 201(10-13)|Kamar 202(15-18)|Kamar 203(20-24)
    '####.....#....D....#.....######', // 02 Connecting Door 201<->202 D(14,2)
    '####.....#....#....#.....######', // 03
    '####.....#....#....#.....######', // 04
    '#...##L####D####D####D#########', // 05 L(6,5) Ruang Arsip (Kartu dari Main Chamber L3!) | Doors N
    '#...........................###', // 06 Lorong Utama Lebar (2-tile Wide Corridor: z=6..7) | Lift Barang (27,6)
    '#...........................###', // 07 Lorong Utama Lebar (z=7) — tangga dipusatkan di z=6.5 dengan filler jamb simetris
    '######D####D####D####D#########', // 08 Doors S: R.Perawat(6,8)|Kamar 204(11,8)|Isolasi(16,8)|Gudang Peralatan(21,8)
    '####.....#....#....#.....######', // 09 R.Perawat(4-8)|Kamar 204(10-13)|Kamar Isolasi(15-18)|Gudang Peralatan(20-24)
    '####.....#....#....#.....######', // 10
    '####.....#....#....#.....######', // 11
    '####.....#....#....#.....######', // 12
    '###############################', // 13
  ],
  fuseBoxGrid: { x: 25, z: 6 },
  fuseBoxFacing: 'S',
  exitGrid: { x: 4, z: 6 },
  exitFacing: 'E',
  stairUpGrid: { x: 2, z: 6 },
  westDownStairGrid: null,
  serviceLiftGrid: { x: 27, z: 6 },
  archiveSafeGrid: { x: 5, z: 1 },
  stunGunGrid: { x: 21, z: 11 },
  heavyRotorGrid: { x: 23, z: 11 },
  safeCodeSpots: [
    { index: 0, gx: 7, gz: 11, roomLabel: 'Ruang Perawat' },
    { index: 1, gx: 12, gz: 2, roomLabel: 'Kamar Pasien 201' },
    { index: 2, gx: 22, gz: 2, roomLabel: 'Kamar Pasien 203' },
    { index: 3, gx: 17, gz: 11, roomLabel: 'Kamar Isolasi' },
  ],
  playerSpawn: { x: 5, z: 6 },
  playerSpawnYaw: -Math.PI / 2,
  entitySpawn: { x: 22, z: 6 },
  lockedDoorGrids: [{ x: 6, z: 5 }],
  rooms: [
    { id: 'stairs_up', name: 'Tangga Utama (Lantai 3 / Basement)', shortName: 'TANGGA ↕', minX: 1, maxX: 3, minZ: 5, maxZ: 7, lightColor: 0x7cd4c2, lightIntensity: 0.9 },
    { id: 'archive_l2', name: 'Ruang Arsip', shortName: 'R. ARSIP', minX: 4, maxX: 8, minZ: 1, maxZ: 4, lightColor: 0xe6885c, lightIntensity: 0.9, isLocked: true },
    { id: 'room_201', name: 'Kamar Pasien 201', shortName: 'KAMAR 201', minX: 10, maxX: 13, minZ: 1, maxZ: 4, lightColor: 0x8fb5ba, lightIntensity: 0.8 },
    { id: 'room_202', name: 'Kamar Pasien 202', shortName: 'KAMAR 202', minX: 15, maxX: 18, minZ: 1, maxZ: 4, lightColor: 0x8fb5ba, lightIntensity: 0.8 },
    { id: 'room_203', name: 'Kamar Pasien 203', shortName: 'KAMAR 203', minX: 20, maxX: 24, minZ: 1, maxZ: 4, lightColor: 0x8ba8b8, lightIntensity: 0.8 },
    { id: 'nurse_station', name: 'Ruang Perawat', shortName: 'R. PERAWAT', minX: 4, maxX: 8, minZ: 9, maxZ: 12, lightColor: 0x99d1c2, lightIntensity: 0.9 },
    { id: 'room_204', name: 'Kamar Pasien 204', shortName: 'KAMAR 204', minX: 10, maxX: 13, minZ: 9, maxZ: 12, lightColor: 0x8fb5ba, lightIntensity: 0.8 },
    { id: 'isolation_room', name: 'Kamar Isolasi', shortName: 'ISOLASI', minX: 15, maxX: 18, minZ: 9, maxZ: 12, lightColor: 0xd44642, lightIntensity: 0.9 },
    { id: 'equipment_room', name: 'Gudang Peralatan', shortName: 'G. PERALATAN', minX: 20, maxX: 24, minZ: 9, maxZ: 12, lightColor: 0xd9a855, lightIntensity: 0.88 },
    { id: 'service_lift_l2', name: 'Lift Barang (Dumbwaiter)', shortName: 'LIFT BARANG', minX: 26, maxX: 27, minZ: 6, maxZ: 7, lightColor: 0xb589f2, lightIntensity: 0.92 },
  ],
  lockers: [
    { id: 'L2_01', x: 8, z: 1, facing: 'S', roomId: 'archive_l2' },
    { id: 'L2_02', x: 10, z: 1, facing: 'S', roomId: 'room_201' },
    { id: 'L2_03', x: 18, z: 1, facing: 'S', roomId: 'room_202' },
    { id: 'L2_04', x: 24, z: 1, facing: 'S', roomId: 'room_203' },
    { id: 'L2_05', x: 4, z: 12, facing: 'N', roomId: 'nurse_station' },
    { id: 'L2_06', x: 10, z: 12, facing: 'N', roomId: 'room_204' },
    { id: 'L2_07', x: 18, z: 12, facing: 'N', roomId: 'isolation_room' },
    { id: 'L2_08', x: 24, z: 12, facing: 'N', roomId: 'equipment_room' },
    { id: 'L2_09', x: 13, z: 6, facing: 'S', roomId: 'corridor' },
    { id: 'L2_10', x: 19, z: 7, facing: 'N', roomId: 'corridor' },
  ],
  wallSigns: [
    { gx: 6, gz: 6, facing: 'S', title: '↑ RUANG ARSIP', subtitle: 'TERKUNCI • KARTU DARI MAIN CHAMBER L3', style: 'warning', height: 2.25 },
    { gx: 6, gz: 7, facing: 'N', title: '↓ RUANG PERAWAT', subtitle: 'POS JAGA & CATATAN', style: 'clinical', height: 2.25 },
    { gx: 16, gz: 7, facing: 'N', title: '↓ KAMAR ISOLASI', subtitle: 'AREA KARANTINA PASIEN', style: 'warning', height: 2.25 },
    { gx: 21, gz: 7, facing: 'N', title: '↓ GUDANG PERALATAN', subtitle: 'PERLENGKAPAN & BEBAN BERAT', style: 'warning', height: 2.25 },
    { gx: 25, gz: 6, facing: 'W', title: 'LIFT BARANG →', subtitle: 'KIRIM BEBAN BERAT KE BASEMENT', style: 'exit', height: 2.3 },
  ],
  props: [
    // Ruang Arsip (4..8, 1..4) — Brankas 4-digit dibangun terpisah di (5,1)!
    { kind: 'glb_bookcase', gx: 7, gz: 1, offsetX: 0, offsetZ: -0.65, rotY: 0, collides: true, radius: 0.52 },
    { kind: 'glb_file_cabinet', gx: 4, gz: 3, offsetX: -0.65, offsetZ: 0, rotY: Math.PI / 2, collides: true, radius: 0.56 },
    { kind: 'glb_desk', gx: 8, gz: 3, offsetX: 0.45, offsetZ: 0, rotY: -Math.PI / 2, collides: true, radius: 0.62 },
    // Kamar Pasien 201 (10..13, 1..4) — 2 Hideable Beds!
    { kind: 'bed', gx: 11, gz: 1, offsetX: 0, offsetZ: -0.25, rotY: 0, collides: true, radius: 0.72 },
    { kind: 'bed', gx: 13, gz: 1, offsetX: 0, offsetZ: -0.25, rotY: 0, collides: true, radius: 0.72 },
    // Kamar Pasien 202 (15..18, 1..4) — 2 Hideable Beds!
    { kind: 'bed', gx: 15, gz: 1, offsetX: 0, offsetZ: -0.25, rotY: 0, collides: true, radius: 0.72 },
    { kind: 'bed', gx: 17, gz: 1, offsetX: 0, offsetZ: -0.25, rotY: 0, collides: true, radius: 0.72 },
    // Kamar Pasien 203 (20..24, 1..4) — 2 Hideable Beds!
    { kind: 'bed', gx: 21, gz: 1, offsetX: 0, offsetZ: -0.25, rotY: 0, collides: true, radius: 0.72 },
    { kind: 'bed', gx: 23, gz: 1, offsetX: 0, offsetZ: -0.25, rotY: 0, collides: true, radius: 0.72 },
    // Ruang Perawat (4..8, 9..12)
    { kind: 'glb_desk_corner', gx: 6, gz: 12, offsetX: 0, offsetZ: 0.35, rotY: Math.PI, collides: true, radius: 0.65 },
    { kind: 'glb_file_cabinet', gx: 8, gz: 11, offsetX: 0.65, offsetZ: 0, rotY: -Math.PI / 2, collides: true, radius: 0.56 },
    // Kamar Pasien 204 (10..13, 9..12) — 2 Hideable Beds!
    { kind: 'bed', gx: 11, gz: 12, offsetX: 0, offsetZ: 0.25, rotY: Math.PI, collides: true, radius: 0.72 },
    { kind: 'bed', gx: 13, gz: 12, offsetX: 0, offsetZ: 0.25, rotY: Math.PI, collides: true, radius: 0.72 },
    // Kamar Isolasi (15..18, 9..12)
    { kind: 'bed', gx: 16, gz: 12, offsetX: 0, offsetZ: 0.25, rotY: Math.PI, collides: true, radius: 0.72 },
    { kind: 'oxygen_trolley', gx: 18, gz: 10, offsetX: 0.4, offsetZ: 0, rotY: -0.6, collides: true, radius: 0.3 },
    { kind: 'glb_desk', gx: 15, gz: 10, offsetX: -0.45, offsetZ: 0, rotY: Math.PI / 2, collides: true, radius: 0.62 },
    // Gudang Peralatan (20..24, 9..12) — Senjata Stun di (21,11) & Rotor Berat di (23,11)!
    { kind: 'morgue_rack', gx: 22, gz: 12, offsetX: 0, offsetZ: 0.55, rotY: Math.PI, collides: true, radius: 0.58 },
    { kind: 'cart', gx: 20, gz: 10, offsetX: -0.3, offsetZ: 0, rotY: 0.4, collides: true, radius: 0.42 },
    { kind: 'wheelchair', gx: 24, gz: 10, offsetX: 0.35, offsetZ: 0, rotY: -1.8, collides: true, radius: 0.45 },
    // Wide Corridor Gurneys (Brankar!)
    { kind: 'stretcher', gx: 18, gz: 6, offsetX: 0, offsetZ: -0.65, rotY: 0.25, collides: true, radius: 0.55 },
    { kind: 'stretcher', gx: 22, gz: 7, offsetX: 0, offsetZ: 0.65, rotY: -0.25, collides: true, radius: 0.55 },
  ],
  lamps: [
    { gx: 6, gz: 6, color: 0x99d4c4, intensity: 1.7, hasLight: true, alarmRed: true },
    { gx: 12, gz: 7, color: 0xc93a32, intensity: 1.5, hasLight: true, alarmRed: true },
    { gx: 19, gz: 6, color: 0x92bab0, intensity: 1.5, hasLight: true, alarmRed: true },
    { gx: 25, gz: 7, color: 0xb589f2, intensity: 1.65, hasLight: true, alarmRed: true },
    { gx: 6, gz: 3, color: 0xe6885c, intensity: 1.45, hasLight: true },
    { gx: 12, gz: 3, color: 0x8fb5ba, intensity: 1.35, hasLight: true },
    { gx: 17, gz: 3, color: 0x8fb5ba, intensity: 1.35, hasLight: true },
    { gx: 22, gz: 3, color: 0x8ba8b8, intensity: 1.35, hasLight: true },
    { gx: 6, gz: 10, color: 0x9ad4c4, intensity: 1.45, hasLight: true },
    { gx: 12, gz: 10, color: 0x8fb5ba, intensity: 1.35, hasLight: true },
    { gx: 17, gz: 10, color: 0xd43832, intensity: 1.6, hasLight: true },
    { gx: 22, gz: 10, color: 0xd9a855, intensity: 1.5, hasLight: true },
  ],
  glassPatches: [
    { gx: 8, gz: 6, radius: 0.85 },
    { gx: 15, gz: 7, radius: 0.85 },
    { gx: 23, gz: 6, radius: 0.85 },
  ],
  waterPuddles: [],
  bloodSpots: [
    { gx: 8, gz: 6, s: 1.9, r: 0.6 },
    { gx: 17, gz: 10, s: 1.9, r: 0.3 },
    { gx: 24, gz: 7, s: 1.6, r: 1.4 },
  ],
  patrolWaypoints: [
    { x: 5, z: 6 }, { x: 10, z: 7 }, { x: 15, z: 6 }, { x: 20, z: 7 }, { x: 24, z: 6 },
    { x: 6, z: 3 }, { x: 12, z: 3 }, { x: 17, z: 3 }, { x: 22, z: 3 },
    { x: 6, z: 10 }, { x: 12, z: 10 }, { x: 17, z: 10 }, { x: 22, z: 10 },
  ],
  titleShowcase: { camX: 5, camZ: 6, lookX: 22, lookZ: 6, entX: 14, entZ: 6 },
};

/**
 * FLOOR 1 / BASEMENT: UTILITY & SEWER (LANTAI 1 / BASEMENT) — Cramped Labyrinth Blueprint 31x14 Grid
 */
export const FLOOR_1_CONFIG: FloorConfig = {
  id: 'floor1',
  floorNumber: 1,
  theme: 'basement',
  title: 'LANTAI 1 — BASEMENT: UTILITAS & PEMBUANGAN',
  subtitle: 'THE QUINTILUM • SEKTOR BASEMENT B1',
  nextFloorId: null,
  prevFloorId: 'floor2',
  keyLabel: 'Kartu Akses Exit',
  lockedRoomLabel: 'Pintu Keluar Darurat',
  exitLabel: 'Pintu Keluar Darurat',
  hasExitGate: true,
  width: 31,
  height: 14,
  rawMap: [
    '###############################', // 00
    '#####....#....#################', // 01 Labirin Pilar Beton(5..13, 1..12) — broken sightline
    '#####.#.#.###.#####......######', // 02 Ruang Generator(19..24, 2..8) — partitioned
    '#####...#...#.#####..#..#######', // 03 Pillar between generators (21,3) + tighter east wall (24,3)
    '#####.###.#.#.######.#...######', // 04 Tight alcove around west generator & fusebox
    '#...#.#...#...##.##.#....######', // 05 Tangga Utama(1..3,5..7) | Tight Pipa Uap(16,5) | Generator
    '#.................D..........##', // 06 D(18,6) Pintu Generator | Lift Barang(28,6)
    '#...#.#.###.#.##.##..##..#.####', // 07 Tight Pipa Uap + Generator southern divider (21..22,7)
    '#####.#...#...#####......#.####', // 08
    '#####.###...###.###D######.####', // 09 D(19,9) Pintu Selatan Generator
    '#####.....#................####', // 10 Genangan Air + Kabel Terbuka(13..26, 10..12)
    '#####.###...#..###.#.###...E..#', // 11 Exit Gate E(27,11) -> Freedom(28..29,11)!
    '#####...#........#.....#...####', // 12 Partitioned flooded alcoves (17,12) & (23,12)
    '###############################', // 13
  ],
  fuseBoxGrid: { x: 22, z: 2 },
  fuseBoxFacing: 'S',
  exitGrid: { x: 27, z: 11 },
  exitFacing: 'W',
  stairUpGrid: { x: 2, z: 6 },
  serviceLiftGrid: { x: 28, z: 6 },
  basementValveGrid: { x: 16, z: 5 },
  generatorSlotGrid: { x: 22, z: 5 },
  playerSpawn: { x: 4, z: 6 },
  playerSpawnYaw: -Math.PI / 2,
  entitySpawn: { x: 16, z: 10 },
  lockedDoorGrids: [],
  rooms: [
    { id: 'stairs_up_b1', name: 'Tangga Utama (Lantai 2)', shortName: 'TANGGA ↑', minX: 1, maxX: 3, minZ: 5, maxZ: 7, lightColor: 0x9e7d52, lightIntensity: 0.8 },
    { id: 'pillars', name: 'Labirin Pilar Beton', shortName: 'LABIRIN BETON', minX: 5, maxX: 13, minZ: 1, maxZ: 12, lightColor: 0x70807a, lightIntensity: 0.72 },
    { id: 'pipe_corridor', name: 'Lorong Pipa Uap Bocor', shortName: 'PIPA UAP', minX: 15, maxX: 17, minZ: 5, maxZ: 7, lightColor: 0x5c8580, lightIntensity: 0.72 },
    { id: 'water_puddles', name: 'Genangan Air & Kabel Terbuka', shortName: 'GENANGAN AIR', minX: 11, maxX: 25, minZ: 10, maxZ: 12, lightColor: 0x4b7d94, lightIntensity: 0.72 },
    { id: 'generator_room', name: 'Ruang Generator', shortName: 'GENERATOR', minX: 19, maxX: 24, minZ: 2, maxZ: 8, lightColor: 0xd93829, lightIntensity: 0.92 },
    { id: 'service_lift_b1', name: 'Lift Barang (Dumbwaiter)', shortName: 'LIFT BARANG', minX: 26, maxX: 28, minZ: 6, maxZ: 6, lightColor: 0xb589f2, lightIntensity: 0.9 },
    { id: 'exit_bay', name: 'Pintu Keluar Darurat', shortName: 'EXIT', minX: 26, maxX: 27, minZ: 10, maxZ: 12, lightColor: 0x34d399, lightIntensity: 0.88 },
  ],
  lockers: [
    { id: 'B1_01', x: 5, z: 1, facing: 'S', roomId: 'pillars' },
    { id: 'B1_02', x: 13, z: 1, facing: 'S', roomId: 'pillars' },
    { id: 'B1_03', x: 5, z: 12, facing: 'N', roomId: 'pillars' },
    { id: 'B1_04', x: 13, z: 12, facing: 'N', roomId: 'water_puddles' },
    { id: 'B1_05', x: 19, z: 2, facing: 'S', roomId: 'generator_room' },
    { id: 'B1_06', x: 24, z: 2, facing: 'S', roomId: 'generator_room' },
    { id: 'B1_07', x: 24, z: 8, facing: 'N', roomId: 'generator_room' },
    { id: 'B1_08', x: 20, z: 12, facing: 'N', roomId: 'water_puddles' },
  ],
  wallSigns: [
    { gx: 16, gz: 6, facing: 'S', title: 'KATUP PIPA UAP ↑', subtitle: 'KONTROL GAS LANTAI 3', style: 'warning', height: 2.25 },
    { gx: 17, gz: 6, facing: 'W', title: 'RUANG GENERATOR →', subtitle: 'PASANG BATERAI L3 & ROTOR L2', style: 'warning', height: 2.25 },
    { gx: 26, gz: 6, facing: 'W', title: 'LIFT BARANG →', subtitle: 'AMBIL BARANG BERAT (1 PER 1)', style: 'clinical', height: 2.25 },
    { gx: 26, gz: 11, facing: 'W', title: 'PINTU KELUAR →', subtitle: 'BUTUH GENERATOR + KARTU EXIT', style: 'exit', height: 2.3 },
    { gx: 17, gz: 12, facing: 'N', title: 'GENANGAN AIR & KABEL', subtitle: 'JONGKOK [C] AGAR SENYAP', style: 'clinical', height: 2.2 },
  ],
  props: [
    // Ruang Generator (19..24, 2..8)
    { kind: 'generator', gx: 20, gz: 3, offsetX: 0, offsetZ: 0, rotY: 0, collides: true, radius: 0.72 },
    { kind: 'generator', gx: 23, gz: 3, offsetX: 0, offsetZ: 0, rotY: Math.PI, collides: true, radius: 0.72 },
    { kind: 'glb_file_cabinet', gx: 20, gz: 8, offsetX: 0, offsetZ: 0.65, rotY: Math.PI, collides: true, radius: 0.56 },
    { kind: 'glb_desk', gx: 23, gz: 7, offsetX: 0, offsetZ: 0, rotY: Math.PI, collides: true, radius: 0.62 },
    // Leaking Steam Pipes overhead
    { kind: 'leaking_pipe', gx: 15, gz: 6, offsetX: 0, offsetZ: 0, rotY: 0, collides: false },
    { kind: 'leaking_pipe', gx: 17, gz: 6, offsetX: 0, offsetZ: 0, rotY: 0, collides: false },
    // Utility clutter
    { kind: 'glb_file_cabinet', gx: 7, gz: 1, offsetX: 0, offsetZ: -0.65, rotY: 0, collides: true, radius: 0.56 },
    { kind: 'glb_bookcase', gx: 11, gz: 1, offsetX: 0, offsetZ: -0.65, rotY: 0, collides: true, radius: 0.52 },
    { kind: 'debris_pile', gx: 9, gz: 5, offsetX: 0, offsetZ: 0, rotY: 0.5, collides: false },
    { kind: 'debris_pile', gx: 22, gz: 10, offsetX: 0, offsetZ: 0, rotY: 1.8, collides: false },
  ],
  lamps: [
    { gx: 6, gz: 6, color: 0xa6895c, intensity: 1.4, hasLight: true, alarmRed: true },
    { gx: 11, gz: 3, color: 0x7b948e, intensity: 1.3, hasLight: true, alarmRed: true },
    { gx: 16, gz: 6, color: 0x628c88, intensity: 1.35, hasLight: true, alarmRed: true },
    { gx: 21, gz: 5, color: 0xd93829, intensity: 1.85, hasLight: true },
    { gx: 27, gz: 6, color: 0xb589f2, intensity: 1.55, hasLight: true },
    { gx: 15, gz: 11, color: 0x528099, intensity: 1.35, hasLight: true },
    { gx: 25, gz: 11, color: 0x34d399, intensity: 1.65, hasLight: true, alarmRed: true },
  ],
  glassPatches: [
    { gx: 11, gz: 6, radius: 0.85 },
    { gx: 16, gz: 6, radius: 0.85 },
    { gx: 22, gz: 10, radius: 0.85 },
  ],
  waterPuddles: [
    { gx: 13, gz: 10, radius: 1.3 },
    { gx: 16, gz: 10, radius: 1.35 },
    { gx: 19, gz: 10, radius: 1.35 },
    { gx: 15, gz: 12, radius: 1.35 },
    { gx: 22, gz: 12, radius: 1.3 },
    { gx: 25, gz: 12, radius: 1.2 },
  ],
  bloodSpots: [
    { gx: 11, gz: 6, s: 1.7, r: 0.5 },
    { gx: 21, gz: 6, s: 1.9, r: 1.4 },
    { gx: 25, gz: 11, s: 1.6, r: -0.6 },
  ],
  patrolWaypoints: [
    { x: 6, z: 6 }, { x: 11, z: 3 }, { x: 11, z: 8 }, { x: 7, z: 10 },
    { x: 16, z: 6 }, { x: 21, z: 6 }, { x: 23, z: 4 }, { x: 26, z: 6 },
    { x: 14, z: 10 }, { x: 19, z: 10 }, { x: 24, z: 10 }, { x: 26, z: 11 },
  ],
  titleShowcase: { camX: 6, camZ: 6, lookX: 21, lookZ: 6, entX: 15, entZ: 6 },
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
  return ch === '#' || ch === 'G' || ch === 'E';
}

export function isGlassTile(gx: number, gz: number): boolean {
  if (gx < 0 || gx >= MAP_WIDTH || gz < 0 || gz >= MAP_HEIGHT) return false;
  return RAW_MAP[gz][gx] === 'G';
}

export function isOpaqueWallTile(gx: number, gz: number): boolean {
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
  if (gz === 3 && gx >= 10 && gx <= 18) return 'Koridor Perimeter Utara';
  if (gz === 11 && gx >= 10 && gx <= 18) return 'Koridor Perimeter Selatan';
  if (gx === 10 && gz >= 4 && gz <= 10) return 'Koridor Perimeter Barat';
  if (gx === 18 && gz >= 4 && gz <= 10) return 'Koridor Perimeter Timur';
  if (gz === 7 && gx >= 5 && gx <= 9) return 'Koridor Akses Barat';
  if (gz === 7 && gx >= 19 && gx <= 24) return 'Koridor Akses Timur';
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
  // Skip the starting tile itself so leaning flush against a slim wall ('#') never self-occludes line of sight!
  const startG = worldToGrid(x0, z0);
  let lastKey = startG.z * MAP_WIDTH + startG.x;
  let wallHits = 0;

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const wx = x0 + dx * t;
    const wz = z0 + dz * t;
    const g = worldToGrid(wx, wz);
    const k = g.z * MAP_WIDTH + g.x;
    if (k === lastKey) continue;
    lastKey = k;

    if (isOpaqueWallTile(g.x, g.z)) {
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
    { gx: 6, gz: 10, ox: 0.1, oz: 0, y: 0.88 },
    { gx: 7, gz: 10, ox: -0.1, oz: 0, y: 0.88 },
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
    [{ gx: 13, gz: 7, y: 0.88 }, { gx: 15, gz: 7, y: 0.88 }, { gx: 14, gz: 6, y: 0.88 }],
    [{ gx: 7, gz: 4, y: 0.88 }, { gx: 6, gz: 4, y: 0.88 }],
    [{ gx: 21, gz: 10, y: 0.88 }, { gx: 22, gz: 10, y: 0.88 }],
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

  // Kartu Akses Lab L3 spawns in Ruang Server or Bilik Dekontaminasi (never inside gas-gated Gudang Kimia!)
  const keyCandidates = shuffle([
    { gx: 6, gz: 4, y: 0.88 },
    { gx: 7, gz: 5, y: 0.88 },
    { gx: 21, gz: 11, y: 0.88 },
    { gx: 22, gz: 9, y: 0.88 },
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
    { gx: 13, gz: 8, y: 0.16 }, { gx: 6, gz: 4, y: 0.16 }, { gx: 21, gz: 10, y: 0.16 },
    { gx: 21, gz: 4, y: 0.16 }, { gx: 15, gz: 8, y: 0.16 }, { gx: 17, gz: 3, y: 0.16 },
    { gx: 7, gz: 11, y: 0.16 },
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
    { gx: 12, gz: 11 }, { gx: 12, gz: 3 }, { gx: 8, gz: 4 },
    { gx: 22, gz: 11 }, { gx: 15, gz: 6 }, { gx: 20, gz: 4 },
  ]).filter((c) => !usedCoords.has(`${c.gx},${c.gz}`));

  for (let i = 0; i < Math.min(5, bottlePool.length); i++) {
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
      { gx: 20, gz: 9 }, { gx: 15, gz: 8 }, { gx: 6, gz: 9 },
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

  const notesData: { spot: { gx: number; gz: number; y: number; ox?: number; oz?: number }; note: LoreNote }[] = [
    {
      spot: { gx: 13, gz: 8, y: 0.88 },
      note: {
        id: 'note_l3_start',
        code: 'LAB-L3 // EVAKUASI',
        title: 'KARANTINA LABORATORIUM LANTAI 3',
        date: '14 November 1998 — 02:10 WIB',
        author: 'dr. Hendra Wijaya (Kepala Riset)',
        body: [
          'Kau baru siuman di Ruang Utama! Hati-hati — dinding Ruang Utama adalah DINDING KACA transparan, Entitas 09 bisa melihatmu dari Koridor Perimeter!',
          'Gunakan Bilik Dekontaminasi di kanan bawah, Loker, atau kolong kasur untuk bersembunyi saat ia berpatroli melingkar.',
        ],
        highlight: 'TIPS: Tekan [TAB] untuk melihat Denah Taktis Lantai 3.',
      },
    },
    {
      spot: { gx: 6, gz: 3, y: 0.88, ox: -1.65, oz: -1.65 },
      note: {
        id: 'note_key_clue',
        code: 'LOG-SERVER // L3-KONTROL',
        title: 'KARTU AKSES & KODE RUANG KONTROL',
        date: '14 November 1998 — 01:45 WIB',
        author: 'Teknisi A. Pratama',
        body: [
          'Ruang Kontrol di sudut barat daya bisa dibuka dengan Terminal Kode Akses di samping pintunya atau Kartu Akses Lab L3.',
          `Berdasarkan log terakhir, kartu akses tertinggal di ${keyRoomName}.`,
        ],
        highlight: `PETUNJUK: Kartu Akses Lab L3 berada di ${keyRoomName.toUpperCase()}.`,
      },
    },
    {
      spot: { gx: 17, gz: 3, y: 0.88 },
      note: {
        id: 'note_chem_pipe',
        code: 'SERVIS-UTARA // GUDANG KIMIA',
        title: 'LAPORAN PALANG GUDANG & PIPA UTARA',
        date: '13 November 1998 — 23:40 WIB',
        author: 'Teknisi Utilitas — B. Santoso',
        body: [
          'Palang pintu Gudang Kimia macet dari dalam sebelum evakuasi. Jalur servis belakang di sisi utara masih tembus ke arah barat, tapi pipa utaranya bocor parah.',
          'Aliran gas hanya bisa ditutup dari katup utama di Basement. Jika kau berhasil mengambil Baterai Industri Timbal di dalam, jangan coba-coba membawanya turun lewat tangga — gunakan Lift Barang di ujung timur.',
        ],
        highlight: 'CATATAN: Ikuti jalur pipa utara & periksa katup gas di Basement.',
      },
    },
    {
      spot: { gx: 7, gz: 9, y: 0.88 },
      note: {
        id: 'note_control',
        code: 'OVERRIDE // TANGGA UTAMA',
        title: 'AKSES MENUJU BANGSAL LANTAI 2',
        date: '14 November 1998 — 02:25 WIB',
        author: 'Kepala Keamanan — H. Pranoto',
        body: [
          'Tangga Utama menuju Lantai 2 berada di ujung paling barat (kiri). Turunlah ke Lantai 2 lalu Basement jika butuh memutus jalur utilitas fasilitas.',
        ],
        highlight: 'PERINGATAN: Lantai 2 memiliki Lorong Utama panjang — waspadai garis pandang lurus!',
      },
    },
  ];

  notesData.forEach(({ spot, note }) => {
    items.push({
      id: note.id,
      kind: 'note',
      gx: spot.gx,
      gz: spot.gz,
      offsetX: spot.ox ?? 0.2,
      offsetZ: spot.oz ?? -0.12,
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

  // 1. Guaranteed fuse inside locked Ruang Arsip (4..8, 1..4)
  const isoSpot = pickRandom([
    { gx: 6, gz: 2, ox: 0, oz: 0, y: 0.88 },
    { gx: 7, gz: 3, ox: -0.1, oz: 0, y: 0.88 },
  ]);
  reserve(isoSpot.gx, isoSpot.gz);
  items.push({
    id: 'f2_fuse_archive',
    kind: 'fuse',
    gx: isoSpot.gx,
    gz: isoSpot.gz,
    offsetX: isoSpot.ox,
    offsetZ: isoSpot.oz,
    y: isoSpot.y,
    roomName: 'Ruang Arsip',
  });

  // 2. Remaining 3 fuses across Nurse, 201/202/203, 204/Isolasi/Gudang
  const fuseWings: { gx: number; gz: number; y: number }[][] = [
    [{ gx: 6, gz: 10, y: 0.88 }, { gx: 12, gz: 3, y: 0.88 }],
    [{ gx: 17, gz: 3, y: 0.88 }, { gx: 12, gz: 10, y: 0.88 }],
    [{ gx: 22, gz: 3, y: 0.88 }, { gx: 22, gz: 10, y: 0.88 }],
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

  // 3. Floor 2 keyRoomName points to Main Chamber L3 (Kartu Akses Ruang Arsip berada di Main Chamber L3!)
  const keyRoomName = 'Ruang Utama (Lantai 3)';

  // 4. Spare batteries
  const batteryCount = difficulty === 'normal' ? 5 : 4;
  const batteryPool = shuffle([
    { gx: 5, gz: 4, y: 0.16 }, { gx: 11, gz: 3, y: 0.16 }, { gx: 16, gz: 3, y: 0.16 },
    { gx: 5, gz: 10, y: 0.16 }, { gx: 16, gz: 10, y: 0.16 }, { gx: 23, gz: 10, y: 0.16 },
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
    { gx: 7, gz: 10 }, { gx: 13, gz: 3 }, { gx: 18, gz: 3 },
    { gx: 20, gz: 10 }, { gx: 14, gz: 6 },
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
      { gx: 7, gz: 2 }, { gx: 11, gz: 11 }, { gx: 21, gz: 11 },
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
  const notesData: { spot: { gx: number; gz: number; y: number; ox?: number; oz?: number }; note: LoreNote }[] = [
    {
      spot: { gx: 6, gz: 11, y: 0.88 },
      note: {
        id: 'note_l2_nurse',
        code: 'BANGSAL-L2 // PIKET',
        title: 'RUANG ARSIP & BRANKAS EVAKUASI',
        date: '14 November 1998 — 02:40 WIB',
        author: 'Sr. Ratna (Perawat Jaga)',
        body: [
          'Ruang Arsip di sudut barat laut terkunci rapat — Kartu Akses Ruang Arsip tertinggal di Ruang Utama (Main Chamber) Lantai 3!',
          'Di dalam Ruang Arsip ada Brankas berisi Kartu Akses Exit. Kumpulkan 4 potongan kode brankas yang tersebar di bangsal Lantai 2 ini.',
        ],
        highlight: 'PETUNJUK: Ambil Kartu Akses Ruang Arsip di Main Chamber Lantai 3 & kumpulkan 4 kode brankas di Lantai 2.',
      },
    },
    {
      spot: { gx: 22, gz: 10, y: 0.88 },
      note: {
        id: 'note_l2_isolasi',
        code: 'GUDANG-L2 // PERALATAN',
        title: 'PISTOL BIUS & LIFT BARANG',
        date: '14 November 1998 — 03:05 WIB',
        author: 'Kepala Keamanan — H. Pranoto',
        body: [
          'Di Gudang Peralatan ada Pistol Bius Taktis — 2 tembakan tepat mengenai Entitas 09 akan membuatnya lumpuh sementara (durasi tergantung lantai).',
          'Komponen Rotor Generator di gudang ini terlalu berat untuk dibawa lewat tangga. Kirim ke Basement lewat Lift Barang di ujung timur koridor!',
        ],
        highlight: 'TIPS: Klik Kiri / [V] untuk menembak Pistol Bius • Kirim Rotor Berat via Lift Barang Timur.',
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
  const usedCoords = new Set<string>();
  const reserve = (gx: number, gz: number) => usedCoords.add(`${gx},${gz}`);

  for (const lk of LOCKER_DEFS) reserve(lk.x, lk.z);
  reserve(PLAYER_SPAWN_GRID.x, PLAYER_SPAWN_GRID.z);
  reserve(FUSE_BOX_GRID.x, FUSE_BOX_GRID.z);

  const items: SpawnedItemDef[] = [];
  const keyRoomName = 'Brankas Ruang Arsip (Lantai 2)';

  // Spare batteries
  const batteryCount = difficulty === 'normal' ? 5 : 4;
  const batteryPool = shuffle([
    { gx: 7, gz: 3, y: 0.16 }, { gx: 11, gz: 3, y: 0.16 }, { gx: 7, gz: 10, y: 0.16 },
    { gx: 16, gz: 10, y: 0.16 }, { gx: 22, gz: 7, y: 0.16 }, { gx: 24, gz: 10, y: 0.16 },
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

  // Throwable bottles
  const bottlePool = shuffle([
    { gx: 9, gz: 3 }, { gx: 15, gz: 6 }, { gx: 9, gz: 10 },
    { gx: 21, gz: 10 }, { gx: 25, gz: 6 },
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

  // Medkit
  if (difficulty === 'normal') {
    const medCandidates = shuffle([
      { gx: 11, gz: 2 }, { gx: 20, gz: 6 }, { gx: 23, gz: 10 },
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

  // Basement B1 Lore Notes
  const notesData: { spot: { gx: number; gz: number; y: number; ox?: number; oz?: number }; note: LoreNote }[] = [
    {
      spot: { gx: 15, gz: 6, y: 0.88 },
      note: {
        id: 'note_b1_entry',
        code: 'BASEMENT-B1 // UTILITAS',
        title: 'PROTOKOL GENERATOR & LIFT BARANG',
        date: '14 November 1998 — 03:20 WIB',
        author: 'Kepala Teknisi — Ir. Darmawan',
        body: [
          'Katup Pipa Uap di lorong ini menghentikan kebocoran gas di jalur servis utara Lantai 3.',
          'Lift Barang di sisi timur hanya mampu menampung SATU barang berat sekaligus! Ambil barang yang turun ke Basement terlebih dahulu, pasang ke Generator, baru kirim barang kedua dari atas.',
        ],
        highlight: 'SYARAT KABUR: Hidupkan Generator (Baterai L3 + Rotor L2) + bawa Kartu Akses Exit dari Brankas Lantai 2!',
      },
    },
    {
      spot: { gx: 23, gz: 6, y: 0.88 },
      note: {
        id: 'note_b1_gen',
        code: 'GENSET-B1 // AKHIR',
        title: 'PINTU KELUAR DARURAT BASEMENT',
        date: '14 November 1998 — 03:45 WIB',
        author: 'Kepala Keamanan — H. Pranoto',
        body: [
          'Pasang Baterai Industri Timbal (L3) dan Komponen Rotor Generator (L2) pada Panel Generator ini untuk menyalakan daya penuh.',
          'Setelah Generator aktif, gunakan Kartu Akses Exit dari Brankas Ruang Arsip Lantai 2 pada Pintu Keluar Darurat di sudut tenggara untuk melarikan diri!',
        ],
        highlight: 'PERINGATAN: Menyalakan Generator akan memicu suara bising yang menarik Entitas 09!',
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
