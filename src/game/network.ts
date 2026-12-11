import Peer, { DataConnection } from 'peerjs';
import { Difficulty, EntityAIState, FacilityCrossFloorState, FloorId, PuzzleRuntimeState } from './types';

export type NetRole = 'offline' | 'host' | 'client';
export type NetStatus = 'idle' | 'connecting' | 'waiting' | 'connected' | 'error';

export interface RemotePlayerState {
  peerId: string;
  name: string;
  floorId: FloorId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  crouching: boolean;
  sprinting: boolean;
  flashlightOn: boolean;
  hiding: boolean;
  alive: boolean;
  lockerId: string | null;
  lockerFrontX: number;
  lockerFrontZ: number;
}

export interface NetFloorItems {
  items: unknown[];
  keyRoomName: string;
  totalNotes: number;
}

export type NetMessage =
  | { type: 'hello'; name: string }
  | { type: 'lobby_info'; peers: { peerId: string; name: string }[] }
  | { type: 'start_game'; difficulty: Difficulty; startFloorId: FloorId; sessionSeed?: number }
  | { type: 'floor_items'; floorId: FloorId; data: NetFloorItems }
  | { type: 'entity_attack'; targetPeerId: string; fromLocker: boolean }
  | { type: 'player_state'; state: RemotePlayerState }
  | {
      type: 'entity_state';
      floorId: FloorId;
      x: number;
      z: number;
      yaw: number;
      aiState: EntityAIState;
      visible: boolean;
    }
  | {
      type: 'door_toggle';
      floorId: FloorId;
      doorId: string;
      isOpen: boolean;
      unlocked: boolean;
      targetAngle: number;
    }
  | {
      type: 'container_toggle';
      floorId: FloorId;
      containerId: string;
      isOpen: boolean;
    }
  | {
      type: 'item_pickup';
      floorId: FloorId;
      itemId: string;
      kind: string;
      byName: string;
    }
  | {
      type: 'fuse_sync';
      floorId: FloorId;
      fusesInstalled: number;
      powerActivated: boolean;
      exitOpen: boolean;
    }
  | {
      type: 'puzzle_sync';
      floorId: FloorId;
      puzzle: PuzzleRuntimeState;
      byName?: string;
    }
  | {
      type: 'puzzle_full_sync';
      sessionSeed: number;
      puzzles: Record<string, PuzzleRuntimeState>;
    }
  | {
      type: 'facility_sync';
      state: FacilityCrossFloorState;
      byName?: string;
      message?: string;
    }
  | {
      type: 'entity_stun';
      floorId: FloorId;
      duration: number;
      byName: string;
    }
  | {
      type: 'player_downed';
      peerId: string;
      name: string;
      floorId: FloorId;
      x: number;
      z: number;
    }
  | {
      type: 'player_revive';
      targetPeerId: string;
      byName: string;
      revivesRemaining: number;
    }
  | {
      type: 'coop_victory';
      byName: string;
    }
  | {
      type: 'coop_gameover';
      cause: string;
    }
  | {
      type: 'lobby_roster';
      members: LobbyMember[];
    }
  | {
      type: 'sound_alert';
      floorId: FloorId;
      x: number;
      z: number;
      radius: number;
      priority: number;
      kind: 'walk' | 'sprint' | 'door' | 'bottle' | 'fuse' | 'power' | 'gasp';
    };

export interface LobbyMember {
  id: string;
  name: string;
  isHost: boolean;
}

export interface NetSnapshot {
  role: NetRole;
  status: NetStatus;
  roomCode: string;
  peerCount: number;
  errorText: string | null;
  lobbyMembers: LobbyMember[];
}

const PEER_PREFIX = 'quintilum-coop-';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export class P2PNetworkManager {
  private peer: Peer | null = null;
  private connections = new Map<string, DataConnection>();
  private peerNames = new Map<string, string>();
  private clientRoster: LobbyMember[] = [];
  private role: NetRole = 'offline';
  private status: NetStatus = 'idle';
  private roomCode = '';
  private errorText: string | null = null;
  public localName = 'Pemain';

  private onSnapshot: (snap: NetSnapshot) => void;
  private onMessage: (msg: NetMessage, fromPeerId: string) => void;
  private onPeerDisconnected: (peerId: string) => void;

  constructor(
    onSnapshot: (snap: NetSnapshot) => void,
    onMessage: (msg: NetMessage, fromPeerId: string) => void,
    onPeerDisconnected: (peerId: string) => void
  ) {
    this.onSnapshot = onSnapshot;
    this.onMessage = onMessage;
    this.onPeerDisconnected = onPeerDisconnected;
  }

  private buildHostRoster(): LobbyMember[] {
    const members: LobbyMember[] = [{ id: 'host', name: this.localName, isHost: true }];
    this.connections.forEach((_conn, peerId) => {
      members.push({
        id: peerId,
        name: this.peerNames.get(peerId) ?? 'Rekan',
        isHost: false,
      });
    });
    return members;
  }

  private broadcastLobbyRoster(): void {
    if (this.role !== 'host') return;
    const members = this.buildHostRoster();
    this.send({ type: 'lobby_roster', members });
  }

  public getSnapshot(): NetSnapshot {
    const lobbyMembers =
      this.role === 'host'
        ? this.buildHostRoster()
        : this.role === 'client'
        ? this.clientRoster.length > 0
          ? this.clientRoster
          : [{ id: 'self', name: this.localName, isHost: false }]
        : [];
    return {
      role: this.role,
      status: this.status,
      roomCode: this.roomCode,
      peerCount: this.connections.size,
      errorText: this.errorText,
      lobbyMembers,
    };
  }

  public getRole(): NetRole {
    return this.role;
  }

  public getLocalPeerId(): string {
    return this.peer?.id ?? 'local';
  }

  private emit(): void {
    this.onSnapshot(this.getSnapshot());
  }

  private createPeerInstance(customId?: string): Peer {
    const config = {
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
        ],
      },
    };
    return customId ? new Peer(customId, config) : new Peer(config);
  }

  private sanitizePlayerName(raw: string | undefined, fallback: string): string {
    const cleaned = (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 16);
    return cleaned.length > 0 ? cleaned : fallback;
  }

  public hostRoom(playerName?: string): void {
    this.disconnect();
    const code = generateRoomCode();
    this.role = 'host';
    this.status = 'connecting';
    this.roomCode = code;
    this.errorText = null;
    this.localName = this.sanitizePlayerName(playerName, 'Host');
    this.emit();

    const peer = this.createPeerInstance(`${PEER_PREFIX}${code}`);
    this.peer = peer;

    peer.on('open', () => {
      this.status = 'waiting';
      this.emit();
    });

    peer.on('connection', (conn) => {
      this.setupConnection(conn);
    });

    peer.on('error', (err) => {
      console.warn('[P2P Host Error]', err);
      this.status = 'error';
      this.errorText = `Gagal membuat room (${err.type || 'network'})`;
      this.emit();
    });
  }

  public joinRoom(rawCode: string, playerName?: string): void {
    const clean = rawCode.trim().toUpperCase().replace(/^QNT-/, '').replace(/[^A-Z0-9]/g, '');
    if (clean.length < 4) {
      this.status = 'error';
      this.errorText = 'Masukkan 4 karakter kode room!';
      this.emit();
      return;
    }
    this.disconnect();
    this.role = 'client';
    this.status = 'connecting';
    this.roomCode = clean;
    this.errorText = null;
    this.localName = this.sanitizePlayerName(playerName, 'Rekan');
    this.emit();

    const peer = this.createPeerInstance();
    this.peer = peer;

    peer.on('open', () => {
      const conn = peer.connect(`${PEER_PREFIX}${clean}`, { reliable: true });
      this.setupConnection(conn);
    });

    peer.on('error', (err) => {
      console.warn('[P2P Client Error]', err);
      this.status = 'error';
      this.errorText =
        err.type === 'peer-unavailable'
          ? `Room ${clean} tidak ditemukan.`
          : `Gagal terhubung (${err.type || 'network'})`;
      this.emit();
    });
  }

  private setupConnection(conn: DataConnection): void {
    conn.on('open', () => {
      this.connections.set(conn.peer, conn);
      this.status = 'connected';
      this.errorText = null;
      conn.send({ type: 'hello', name: this.localName } satisfies NetMessage);
      this.emit();
    });

    conn.on('data', (raw) => {
      if (!raw || typeof raw !== 'object') return;
      const msg = raw as NetMessage;
      if (msg.type === 'hello') {
        this.peerNames.set(conn.peer, msg.name);
        if (this.role === 'host') {
          this.broadcastLobbyRoster();
        }
        this.emit();
      } else if (msg.type === 'lobby_roster' && this.role === 'client') {
        this.clientRoster = msg.members;
        this.emit();
      }
      // Host relays messages from one client to other clients if >2 players
      if (this.role === 'host' && msg.type !== 'hello' && msg.type !== 'lobby_roster' && msg.type !== 'sound_alert' && msg.type !== 'floor_items' && msg.type !== 'entity_attack') {
        this.broadcastExcept(msg, conn.peer);
      }
      this.onMessage(msg, conn.peer);
    });

    conn.on('close', () => {
      this.connections.delete(conn.peer);
      this.peerNames.delete(conn.peer);
      this.onPeerDisconnected(conn.peer);
      if (this.role === 'client') {
        this.status = 'error';
        this.errorText = 'Koneksi ke Host terputus.';
        this.clientRoster = [];
      } else {
        if (this.connections.size === 0) {
          this.status = 'waiting';
        }
        this.broadcastLobbyRoster();
      }
      this.emit();
    });

    conn.on('error', (err) => {
      console.warn('[P2P Conn Error]', err);
    });
  }

  public send(msg: NetMessage): void {
    this.connections.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(msg);
        } catch {
          // ignore closed channel race
        }
      }
    });
  }

  public sendTo(peerId: string, msg: NetMessage): void {
    const conn = this.connections.get(peerId);
    if (conn && conn.open) {
      try {
        conn.send(msg);
      } catch {
        // ignore
      }
    }
  }

  public isConnected(): boolean {
    return this.connections.size > 0;
  }

  public getPeerName(peerId: string): string {
    return this.peerNames.get(peerId) ?? 'Rekan';
  }

  private broadcastExcept(msg: NetMessage, excludePeerId: string): void {
    this.connections.forEach((conn, peerId) => {
      if (peerId !== excludePeerId && conn.open) {
        try {
          conn.send(msg);
        } catch {
          // ignore
        }
      }
    });
  }

  public disconnect(): void {
    this.connections.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // ignore
      }
    });
    this.connections.clear();
    this.peerNames.clear();
    this.clientRoster = [];
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.role = 'offline';
    this.status = 'idle';
    this.roomCode = '';
    this.errorText = null;
    this.emit();
  }
}
