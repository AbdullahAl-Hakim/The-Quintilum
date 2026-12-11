export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'note'
  | 'puzzle'
  | 'jumpscare'
  | 'gameover'
  | 'victory';

export type Difficulty = 'normal' | 'nightmare';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type FloorId = 'floor3' | 'floor2' | 'floor1';

export type HeavyBatteryState = 'in_chem_room' | 'carried' | 'sent_to_basement';

export type HeavyRotorState = 'in_equip_room' | 'carried' | 'sent_to_basement';

export type DumbwaiterCargo = 'empty' | 'battery' | 'rotor';

export interface FacilityCrossFloorState {
  serverRackMoved: boolean;
  gasValveClosed: boolean;
  chemDoorUnlatched: boolean;
  heavyBatteryState: HeavyBatteryState;
  // Floor 2 Hospital Ward Metroidvania state
  hasArchiveKeycard: boolean;
  archiveDoorUnlocked: boolean;
  foundSafeCodeDigits: [boolean, boolean, boolean, boolean];
  archiveSafeOpened: boolean;
  hasExitKeycard: boolean;
  hasStunGun: boolean;
  stunAmmo: number;
  heavyRotorState: HeavyRotorState;
  // Floor 1 Basement Lift (1-at-a-time) & Generator state
  dumbwaiterCargo: DumbwaiterCargo;
  batteryInstalledInGen: boolean;
  rotorInstalledInGen: boolean;
  generatorPowered: boolean;
}

export type PuzzleKind = 'keypad' | 'sequence' | 'item_slot' | 'timed_hold';

export type PuzzleStatus = 'locked' | 'active' | 'solved';

export interface PuzzleRuntimeState {
  id: string;
  floorId: FloorId;
  kind: PuzzleKind;
  label: string;
  description: string;
  status: PuzzleStatus;
  /** keypad: 4-digit target PIN & current entered digits */
  targetCode?: string;
  enteredCode?: string;
  /** sequence: target valve/switch order & current pressed sequence */
  targetSequence?: string[];
  sequenceOptions?: string[];
  currentSequence?: string[];
  /** item_slot: required items & installed count */
  requiredItems?: number;
  installedItems?: number;
  itemLabel?: string;
  /** timed_hold: required hold seconds & current progress 0..1 */
  holdDuration?: number;
  holdProgress?: number;
  /** optional co-op dual switch boost */
  coopBoost?: boolean;
  /** mistake counter for audio/entity alert feedback */
  mistakes: number;
  /** reward triggered when solved */
  rewardType: 'unlock_door' | 'unlock_exit_power' | 'activate_generator';
  rewardTargetId?: string;
}

export interface PuzzleHudSummary {
  id: string;
  label: string;
  kind: PuzzleKind;
  status: PuzzleStatus;
  progressText: string;
}

/**
 * Serializable per-floor persistent state (ready for P2P WebRTC sync!)
 */
export interface FloorRuntimeState {
  floorId: FloorId;
  fusesInstalled: number;
  hasFloorKey: boolean;
  powerActivated: boolean;
  exitUnlockProgress: number;
  exitOpen: boolean;
  unlockedDoorIds: string[];
  openDoorIds: string[];
  openContainerIds?: string[];
  collectedItemIds: string[];
  readNoteIds: string[];
  discoveredTiles: boolean[][];
  keyRoomHint: string;
  puzzles?: Record<string, PuzzleRuntimeState>;
}

export type EntityAIState =
  | 'patrol'
  | 'investigate'
  | 'search'
  | 'chase'
  | 'recoil';

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  subtitle: string;
  maxHealth: number;
  batteryDrainMultiplier: number;
  entitySpeedMultiplier: number;
  entityVisionMultiplier: number;
  entityHearingMultiplier: number;
  exitUnlockDuration: number;
  startBottles: number;
  startSpareBatteries: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  normal: {
    id: 'normal',
    label: 'NORMAL',
    subtitle: '2 Nyawa • AI Adaptif • Baterai Standar',
    maxHealth: 2,
    batteryDrainMultiplier: 1.0,
    entitySpeedMultiplier: 1.0,
    entityVisionMultiplier: 1.0,
    entityHearingMultiplier: 1.0,
    exitUnlockDuration: 7.5,
    startBottles: 1,
    startSpareBatteries: 1,
  },
  nightmare: {
    id: 'nightmare',
    label: 'MIMPI BURUK',
    subtitle: '1 Nyawa • AI Sangat Peka • Baterai Boros',
    maxHealth: 1,
    batteryDrainMultiplier: 1.38,
    entitySpeedMultiplier: 1.15,
    entityVisionMultiplier: 1.25,
    entityHearingMultiplier: 1.28,
    exitUnlockDuration: 10.5,
    startBottles: 1,
    startSpareBatteries: 0,
  },
};

export interface LoreNote {
  id: string;
  code: string;
  title: string;
  date: string;
  author: string;
  body: string[];
  highlight?: string;
}

export interface RoomZone {
  id: string;
  name: string;
  shortName: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  lightColor: number;
  lightIntensity: number;
  isLocked?: boolean;
}

export interface GridPoint {
  x: number;
  z: number;
}

export interface GameStats {
  elapsedSeconds: number;
  fusesInstalled: number;
  notesFound: number;
  totalNotes: number;
  bottlesThrown: number;
  timesHid: number;
  timesSpotted: number;
  distanceMeters: number;
  damageTaken: number;
  causeOfDeath: string;
  rating: 'S' | 'A' | 'B' | 'C' | 'D';
}

export interface InteractPrompt {
  key: string;
  label: string;
  sublabel?: string;
  locked?: boolean;
  progress?: number; // 0..1 for hold actions if any
}

export interface HudSnapshot {
  phase: GamePhase;
  difficulty: Difficulty;
  graphicsQuality: GraphicsQuality;
  floorId: FloorId;
  floorNumber: number;
  floorTitle: string;
  floorSubtitle: string;
  devDisableEnemy: boolean;
  devFreezeEnemy: boolean;
  devFullbright: boolean;
  devUnlimitedStamina: boolean;
  // P2P Co-op status
  netRole: 'offline' | 'host' | 'client';
  netStatus: 'idle' | 'connecting' | 'waiting' | 'connected' | 'error';
  netRoomCode: string;
  netPeerCount: number;
  netError: string | null;
  netLobbyMembers: { id: string; name: string; isHost: boolean }[];
  remotePlayersInfo: { name: string; floorId: FloorId; alive: boolean }[];
  pointerLocked: boolean;
  muted: boolean;
  showBlueprint: boolean;

  // Player status
  health: number;
  maxHealth: number;
  stamina: number; // 0..100
  battery: number; // 0..100
  spareBatteries: number;
  flashlightOn: boolean;
  isCrouching: boolean;
  isSprinting: boolean;
  isHiding: boolean;
  holdingBreath: boolean;
  breath: number; // 0..100
  breathExhausted: boolean;
  noiseLevel: number; // 0..1
  damageFlash: number; // 0..1

  // Inventory & objective
  fusesCarried: number;
  fusesInstalled: number;
  fusesTotal: number;
  hasDoctorKey: boolean;
  hasCabinetKey: boolean;
  carryingHeavyBattery: boolean;
  heavyBatteryState: HeavyBatteryState;
  carryingHeavyRotor: boolean;
  heavyRotorState: HeavyRotorState;
  dumbwaiterCargo: DumbwaiterCargo;
  batteryInstalledInGen: boolean;
  rotorInstalledInGen: boolean;
  generatorPowered: boolean;
  hasArchiveKeycard: boolean;
  hasExitKeycard: boolean;
  archiveSafeOpened: boolean;
  safeCodeDisplay: string; // e.g. "4 _ 7 _"
  safeCodesFoundCount: number;
  hasStunGun: boolean;
  stunAmmo: number;
  entityStunHits: number;
  entityStunRemaining: number;
  gasValveClosed: boolean;
  serverRackMoved: boolean;
  chemDoorUnlatched: boolean;
  inToxicGas: boolean;
  bottles: number;
  maxBottles: number;
  medkits: number;
  powerActivated: boolean;
  exitUnlockProgress: number; // 0..1
  exitOpen: boolean;
  currentRoomName: string;
  objectiveText: string;
  objectiveSubtext: string;

  // Interaction & feedback
  prompt: InteractPrompt | null;
  toastText: string | null;
  toastTone: 'neutral' | 'warn' | 'danger' | 'success';
  activeNote: LoreNote | null;
  activePuzzle: PuzzleRuntimeState | null;
  floorPuzzles: PuzzleHudSummary[];

  // Co-op downed / spectate / revive status
  isDowned: boolean;
  spectateTargetName: string | null;
  revivesRemaining: number;

  // Horror tension / sensor
  entityDistance: number;
  emfLevel: number; // 0..5
  detectionMeter: number; // 0..1
  entityState: EntityAIState;
  staticIntensity: number; // 0..1
  heartbeatRate: number; // 0..1

  // Blueprint data
  playerGridX: number;
  playerGridZ: number;
  playerYaw: number;
  discoveredTiles: boolean[][];
  lockerPositions: { x: number; z: number; roomId: string }[];
  doorStates: { x: number; z: number; locked: boolean; unlocked: boolean; open: boolean }[];
  fuseBoxGrid: GridPoint;
  exitGrid: GridPoint;
  serviceLiftGrid: GridPoint | null;
  gasLeakGrid: GridPoint | null;
  puzzleMarkers: { id: string; x: number; z: number; solved: boolean }[];

  // End stats
  stats: GameStats;
  notesFoundCount: number;
  totalNotesCount: number;
}
