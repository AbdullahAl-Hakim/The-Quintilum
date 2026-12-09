import {
  FloorId,
  LoreNote,
  PuzzleHudSummary,
  PuzzleKind,
  PuzzleRuntimeState,
} from './types';

export interface PuzzleAnchorDef {
  id: string;
  floorId: FloorId;
  gx: number;
  gz: number;
  facing: 'N' | 'S' | 'E' | 'W';
  kind: PuzzleKind;
  label: string;
  description: string;
  rewardType: PuzzleRuntimeState['rewardType'];
  rewardTargetId?: string;
  requiredItems?: number;
  itemLabel?: string;
  holdDuration?: number;
  sequenceOptions?: string[];
}

export type PuzzleActionPayload =
  | { type: 'keypad_digit'; digit: string }
  | { type: 'keypad_clear' }
  | { type: 'keypad_backspace' }
  | { type: 'keypad_submit' }
  | { type: 'sequence_press'; token: string }
  | { type: 'sequence_reset' }
  | { type: 'item_install'; amount: number }
  | { type: 'timed_hold_step'; delta: number; coopActive?: boolean }
  | { type: 'force_solve' };

export interface PuzzleActionResult {
  changed: boolean;
  solvedNow: boolean;
  mistakeNow: boolean;
  feedbackText?: string;
  feedbackTone?: 'neutral' | 'warn' | 'danger' | 'success';
  noiseRadius?: number;
  state: PuzzleRuntimeState;
}

/** Deterministic PRNG so Host & Client generate identical dynamic puzzle solutions. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Default world anchors for modular puzzles on each floor.
 * Placed on walkable/wall-adjacent tiles that fit the current 3-floor layout
 * without blocking corridors, ready for Scope 3 expansion.
 */
export const FLOOR_PUZZLE_ANCHORS: Record<FloorId, PuzzleAnchorDef[]> = {
  floor3: [
    {
      id: 'f3_control_keypad',
      floorId: 'floor3',
      gx: 18,
      gz: 11,
      facing: 'E',
      kind: 'keypad',
      label: 'Terminal Kode Ruang Kontrol',
      description: 'Masukkan 4 digit kode akses riset (cek arsip catatan Lantai 3).',
      rewardType: 'unlock_door',
      rewardTargetId: 'locked_room',
    },
  ],
  floor2: [
    {
      id: 'f2_isolation_override',
      floorId: 'floor2',
      gx: 17,
      gz: 5,
      facing: 'S',
      kind: 'timed_hold',
      label: 'Saklar Override Ruang Isolasi',
      description: 'Tahan panel daya darurat untuk memutus kunci magnetik Ruang Isolasi (lebih cepat jika Co-op).',
      rewardType: 'unlock_door',
      rewardTargetId: 'locked_room',
      holdDuration: 4.5,
    },
  ],
  floor1: [
    {
      id: 'f1_valve_sequence',
      floorId: 'floor1',
      gx: 14,
      gz: 4,
      facing: 'S',
      kind: 'sequence',
      label: 'Panel Urutan Katup Tekanan',
      description: 'Aktifkan katup tekanan sesuai urutan protokol basement (cek catatan Lantai 1).',
      rewardType: 'unlock_door',
      rewardTargetId: 'locked_room',
      sequenceOptions: ['V1', 'V2', 'V3', 'V4'],
    },
    {
      id: 'f1_main_fusebox',
      floorId: 'floor1',
      gx: 21,
      gz: 4,
      facing: 'W',
      kind: 'item_slot',
      label: 'Panel Sekering Utama',
      description: 'Pasang 4 sekering utama lalu tarik tuas daya untuk membuka Pintu Keluar Utama.',
      rewardType: 'unlock_exit_power',
      requiredItems: 4,
      itemLabel: 'Sekering',
    },
  ],
};

function cloneState(s: PuzzleRuntimeState): PuzzleRuntimeState {
  return {
    ...s,
    targetSequence: s.targetSequence ? [...s.targetSequence] : undefined,
    sequenceOptions: s.sequenceOptions ? [...s.sequenceOptions] : undefined,
    currentSequence: s.currentSequence ? [...s.currentSequence] : undefined,
  };
}

export class PuzzleManager {
  private sessionSeed: number;
  private states = new Map<string, PuzzleRuntimeState>();

  constructor(seed?: number) {
    this.sessionSeed = seed ?? Math.floor(Math.random() * 899999 + 100000);
    this.resetAll(this.sessionSeed);
  }

  public getSessionSeed(): number {
    return this.sessionSeed;
  }

  public resetAll(seed?: number): void {
    this.sessionSeed = seed ?? Math.floor(Math.random() * 899999 + 100000);
    this.states.clear();

    const rng = mulberry32(this.sessionSeed);

    (['floor3', 'floor2', 'floor1'] as FloorId[]).forEach((floorId) => {
      const defs = FLOOR_PUZZLE_ANCHORS[floorId] ?? [];
      for (const def of defs) {
        const st: PuzzleRuntimeState = {
          id: def.id,
          floorId: def.floorId,
          kind: def.kind,
          label: def.label,
          description: def.description,
          status: 'active',
          mistakes: 0,
          rewardType: def.rewardType,
          rewardTargetId: def.rewardTargetId,
        };

        if (def.kind === 'keypad') {
          let code = '';
          for (let i = 0; i < 4; i++) {
            code += String(Math.floor(rng() * 10));
          }
          st.targetCode = code;
          st.enteredCode = '';
        } else if (def.kind === 'sequence') {
          const opts = [...(def.sequenceOptions ?? ['V1', 'V2', 'V3', 'V4'])];
          const shuffled = [...opts];
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = shuffled[i];
            shuffled[i] = shuffled[j];
            shuffled[j] = tmp;
          }
          st.sequenceOptions = opts;
          st.targetSequence = shuffled;
          st.currentSequence = [];
        } else if (def.kind === 'item_slot') {
          st.requiredItems = def.requiredItems ?? 4;
          st.installedItems = 0;
          st.itemLabel = def.itemLabel ?? 'Sekering';
        } else if (def.kind === 'timed_hold') {
          st.holdDuration = def.holdDuration ?? 4.5;
          st.holdProgress = 0;
          st.coopBoost = false;
        }

        this.states.set(st.id, st);
      }
    });
  }

  public getPuzzle(id: string): PuzzleRuntimeState | null {
    const s = this.states.get(id);
    return s ? cloneState(s) : null;
  }

  public getFloorPuzzles(floorId: FloorId): PuzzleRuntimeState[] {
    const out: PuzzleRuntimeState[] = [];
    this.states.forEach((st) => {
      if (st.floorId === floorId) out.push(cloneState(st));
    });
    return out;
  }

  public getFloorSummaries(floorId: FloorId): PuzzleHudSummary[] {
    return this.getFloorPuzzles(floorId).map((p) => {
      let progressText = p.status === 'solved' ? 'SELESAI' : 'AKTIF';
      if (p.status !== 'solved') {
        if (p.kind === 'keypad') {
          progressText = `PIN ${(p.enteredCode ?? '').padEnd(4, '_')}`;
        } else if (p.kind === 'sequence') {
          progressText = `${p.currentSequence?.length ?? 0}/${p.targetSequence?.length ?? 4}`;
        } else if (p.kind === 'item_slot') {
          progressText = `${p.installedItems ?? 0}/${p.requiredItems ?? 4}`;
        } else if (p.kind === 'timed_hold') {
          progressText = `${Math.round((p.holdProgress ?? 0) * 100)}%`;
        }
      }
      return {
        id: p.id,
        label: p.label,
        kind: p.kind,
        status: p.status,
        progressText,
      };
    });
  }

  /** Dynamic clue helper: injects active floor puzzle codes into LoreNote copy without mutating originals. */
  public enrichLoreNote(floorId: FloorId, note: LoreNote): LoreNote {
    const floorPuzzles = this.getFloorPuzzles(floorId);
    const keypad = floorPuzzles.find((p) => p.kind === 'keypad');
    const seq = floorPuzzles.find((p) => p.kind === 'sequence');
    const hold = floorPuzzles.find((p) => p.kind === 'timed_hold');

    const pinStr = keypad?.targetCode ?? '0000';
    const seqStr = (seq?.targetSequence ?? ['V1', 'V2', 'V3', 'V4']).join(' → ');

    const replaceTokens = (txt: string) =>
      txt
        .replace(/\{\{PIN_CODE\}\}/g, pinStr)
        .replace(/\{\{VALVE_SEQ\}\}/g, seqStr);

    const enriched: LoreNote = {
      ...note,
      body: note.body.map(replaceTokens),
      highlight: note.highlight ? replaceTokens(note.highlight) : undefined,
    };

    // Attach guaranteed dynamic clue to the primary clue note of each floor so no soft-lock can occur
    if (floorId === 'floor3' && keypad && (note.id === 'note_l3_start' || note.id === 'note_key_clue')) {
      const clueLine = `KODE TERMINAL RUANG KONTROL SESI INI: [ ${pinStr} ]`;
      enriched.highlight = enriched.highlight ? `${enriched.highlight} • ${clueLine}` : clueLine;
    } else if (floorId === 'floor2' && hold && (note.id === 'note_l2_nurse' || note.id === 'note_l2_isolasi')) {
      const clueLine = 'OVERRIDE DARURAT: Tahan Panel Override Isolasi di koridor tengah untuk memutus kunci magnetik.';
      enriched.highlight = enriched.highlight ? `${enriched.highlight} • ${clueLine}` : clueLine;
    } else if (floorId === 'floor1' && seq && (note.id === 'note_b1_entry' || note.id === 'note_b1_gen')) {
      const clueLine = `URUTAN KATUP TEKANAN SESI INI: [ ${seqStr} ]`;
      enriched.highlight = enriched.highlight ? `${enriched.highlight} • ${clueLine}` : clueLine;
    }

    return enriched;
  }

  public getFloorClueSignText(floorId: FloorId): { title: string; subtitle: string } | null {
    const floorPuzzles = this.getFloorPuzzles(floorId);
    const keypad = floorPuzzles.find((p) => p.kind === 'keypad');
    if (keypad?.targetCode) {
      return {
        title: 'PROTOKOL AKSES',
        subtitle: `PIN DARURAT: ${keypad.targetCode.slice(0, 2)}-- (CEK ARSIP)`,
      };
    }
    const seq = floorPuzzles.find((p) => p.kind === 'sequence');
    if (seq?.targetSequence) {
      return {
        title: 'KATUP TEKANAN',
        subtitle: `MULAI: ${seq.targetSequence[0]} → ${seq.targetSequence[1]} → ...`,
      };
    }
    return null;
  }

  public applyAction(puzzleId: string, action: PuzzleActionPayload): PuzzleActionResult | null {
    const st = this.states.get(puzzleId);
    if (!st) return null;

    if (st.status === 'solved') {
      return {
        changed: false,
        solvedNow: false,
        mistakeNow: false,
        feedbackText: `${st.label} sudah terselesaikan.`,
        feedbackTone: 'success',
        state: cloneState(st),
      };
    }

    if (action.type === 'force_solve') {
      st.status = 'solved';
      if (st.kind === 'keypad' && st.targetCode) st.enteredCode = st.targetCode;
      if (st.kind === 'sequence' && st.targetSequence) st.currentSequence = [...st.targetSequence];
      if (st.kind === 'item_slot' && st.requiredItems) st.installedItems = st.requiredItems;
      if (st.kind === 'timed_hold') st.holdProgress = 1;
      return {
        changed: true,
        solvedNow: true,
        mistakeNow: false,
        feedbackText: `${st.label} berhasil diaktifkan!`,
        feedbackTone: 'success',
        state: cloneState(st),
      };
    }

    if (st.kind === 'keypad') {
      const target = st.targetCode ?? '0000';
      if (action.type === 'keypad_digit') {
        const cur = st.enteredCode ?? '';
        if (cur.length >= target.length) {
          return { changed: false, solvedNow: false, mistakeNow: false, state: cloneState(st) };
        }
        st.enteredCode = cur + action.digit.slice(0, 1);
        return { changed: true, solvedNow: false, mistakeNow: false, state: cloneState(st) };
      }
      if (action.type === 'keypad_backspace') {
        const cur = st.enteredCode ?? '';
        st.enteredCode = cur.slice(0, -1);
        return { changed: true, solvedNow: false, mistakeNow: false, state: cloneState(st) };
      }
      if (action.type === 'keypad_clear') {
        st.enteredCode = '';
        return { changed: true, solvedNow: false, mistakeNow: false, state: cloneState(st) };
      }
      if (action.type === 'keypad_submit') {
        if ((st.enteredCode ?? '') === target) {
          st.status = 'solved';
          return {
            changed: true,
            solvedNow: true,
            mistakeNow: false,
            feedbackText: `Kode diterima! ${st.label} terbuka.`,
            feedbackTone: 'success',
            noiseRadius: 16,
            state: cloneState(st),
          };
        }
        st.mistakes++;
        st.enteredCode = '';
        return {
          changed: true,
          solvedNow: false,
          mistakeNow: true,
          feedbackText: 'Kode salah! Alarm singkat berbunyi — cek kembali catatan arsip.',
          feedbackTone: 'danger',
          noiseRadius: 24,
          state: cloneState(st),
        };
      }
    }

    if (st.kind === 'sequence') {
      const target = st.targetSequence ?? [];
      if (action.type === 'sequence_reset') {
        st.currentSequence = [];
        return { changed: true, solvedNow: false, mistakeNow: false, state: cloneState(st) };
      }
      if (action.type === 'sequence_press') {
        const cur = st.currentSequence ?? [];
        const expected = target[cur.length];
        if (action.token === expected) {
          cur.push(action.token);
          st.currentSequence = cur;
          if (cur.length >= target.length) {
            st.status = 'solved';
            return {
              changed: true,
              solvedNow: true,
              mistakeNow: false,
              feedbackText: `Tekanan stabil! ${st.label} selesai.`,
              feedbackTone: 'success',
              noiseRadius: 22,
              state: cloneState(st),
            };
          }
          return {
            changed: true,
            solvedNow: false,
            mistakeNow: false,
            feedbackText: `Katup ${action.token} benar (${cur.length}/${target.length}).`,
            feedbackTone: 'neutral',
            noiseRadius: 10,
            state: cloneState(st),
          };
        }
        st.mistakes++;
        st.currentSequence = [];
        return {
          changed: true,
          solvedNow: false,
          mistakeNow: true,
          feedbackText: `Urutan katup salah (${action.token})! Tekanan meledak & direset!`,
          feedbackTone: 'danger',
          noiseRadius: 28,
          state: cloneState(st),
        };
      }
    }

    if (st.kind === 'item_slot' && action.type === 'item_install') {
      const req = st.requiredItems ?? 4;
      const cur = st.installedItems ?? 0;
      const add = Math.max(0, Math.min(action.amount, req - cur));
      if (add <= 0) {
        return { changed: false, solvedNow: false, mistakeNow: false, state: cloneState(st) };
      }
      st.installedItems = cur + add;
      const solvedNow = st.installedItems >= req;
      if (solvedNow) st.status = 'solved';
      return {
        changed: true,
        solvedNow,
        mistakeNow: false,
        feedbackText: solvedNow
          ? `Semua ${st.itemLabel ?? 'komponen'} terpasang!`
          : `${st.itemLabel ?? 'Komponen'} terpasang (${st.installedItems}/${req}).`,
        feedbackTone: solvedNow ? 'success' : 'warn',
        noiseRadius: 34,
        state: cloneState(st),
      };
    }

    if (st.kind === 'timed_hold' && action.type === 'timed_hold_step') {
      const dur = Math.max(0.5, st.holdDuration ?? 4.5);
      const speedMult = action.coopActive ? 1.85 : 1.0;
      st.coopBoost = Boolean(action.coopActive);
      const next = Math.min(1, Math.max(0, (st.holdProgress ?? 0) + (action.delta * speedMult) / dur));
      const changed = Math.abs(next - (st.holdProgress ?? 0)) > 0.0001;
      st.holdProgress = next;
      const solvedNow = next >= 1;
      if (solvedNow) st.status = 'solved';
      return {
        changed,
        solvedNow,
        mistakeNow: false,
        feedbackText: solvedNow ? `${st.label} berhasil diaktifkan!` : undefined,
        feedbackTone: solvedNow ? 'success' : 'neutral',
        noiseRadius: solvedNow ? 24 : undefined,
        state: cloneState(st),
      };
    }

    return { changed: false, solvedNow: false, mistakeNow: false, state: cloneState(st) };
  }

  public serializeFloor(floorId: FloorId): Record<string, PuzzleRuntimeState> {
    const out: Record<string, PuzzleRuntimeState> = {};
    this.states.forEach((st, id) => {
      if (st.floorId === floorId) out[id] = cloneState(st);
    });
    return out;
  }

  public hydrateFloor(floorId: FloorId, map?: Record<string, PuzzleRuntimeState>): void {
    if (!map) return;
    Object.values(map).forEach((st) => {
      if (st.floorId === floorId) {
        this.states.set(st.id, cloneState(st));
      }
    });
  }

  public serializeAll(): { sessionSeed: number; puzzles: Record<string, PuzzleRuntimeState> } {
    const puzzles: Record<string, PuzzleRuntimeState> = {};
    this.states.forEach((st, id) => {
      puzzles[id] = cloneState(st);
    });
    return { sessionSeed: this.sessionSeed, puzzles };
  }

  public hydrateSingle(state: PuzzleRuntimeState): void {
    this.states.set(state.id, cloneState(state));
  }

  public hydrateAll(payload: { sessionSeed: number; puzzles: Record<string, PuzzleRuntimeState> }): void {
    this.resetAll(payload.sessionSeed);
    Object.values(payload.puzzles).forEach((st) => {
      this.states.set(st.id, cloneState(st));
    });
  }
}
