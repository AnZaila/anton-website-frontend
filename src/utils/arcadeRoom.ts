export type ArcadeRoomGame = 'gomoku' | 'dawn-bay' | 'draw-guess' | 'zombie-survivor';

export type RoomPlayer = {
  id: string;
  slot: number;
  name: string;
  ready: boolean;
  meta: Record<string, unknown>;
};

export type RoomState = {
  code: string;
  game: ArcadeRoomGame;
  selfId: string;
  hostId: string;
  players: RoomPlayer[];
  meta: Record<string, unknown>;
};

export type ArcadeServerMessage =
  | {
      type: 'joined';
      code: string;
      game: ArcadeRoomGame;
      selfId: string;
      hostId: string;
      players: RoomPlayer[];
      meta: Record<string, unknown>;
      serverTime: number;
    }
  | {
      type: 'room_update';
      code: string;
      game: ArcadeRoomGame;
      hostId: string;
      players: RoomPlayer[];
      meta: Record<string, unknown>;
    }
  | {
      type: 'player_left';
      code: string;
      game: ArcadeRoomGame;
      playerId: string;
      hostId: string;
      players: RoomPlayer[];
      meta: Record<string, unknown>;
    }
  | { type: 'left' }
  | { type: 'relay'; from: string; payload: unknown }
  | { type: 'broadcast'; from: string; payload: unknown; serverTime: number }
  | { type: 'pong'; now: number }
  | { type: 'error'; code: string; message: string };

export function arcadeWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/arcade`;
}

export class ArcadeRoomClient {
  private ws: WebSocket | null = null;
  private onMessage: (msg: ArcadeServerMessage) => void;
  private onClose: () => void;
  private onError: () => void;

  constructor(handlers: {
    onMessage: (msg: ArcadeServerMessage) => void;
    onClose: () => void;
    onError: () => void;
  }) {
    this.onMessage = handlers.onMessage;
    this.onClose = handlers.onClose;
    this.onError = handlers.onError;
  }

  private ensureOpen(): Promise<WebSocket> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve(this.ws);
    }
    this.close();
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(arcadeWsUrl());
      this.ws = ws;
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          try { ws.close(); } catch { /* ignore */ }
          reject(new Error('WS_TIMEOUT'));
          this.onError();
        }
      }, 6000);

      ws.onopen = () => {
        window.clearTimeout(timer);
        settled = true;
        resolve(ws);
      };
      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as ArcadeServerMessage;
          this.onMessage(parsed);
        } catch {
          /* ignore malformed frame */
        }
      };
      ws.onerror = () => {
        window.clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(new Error('WS_CONNECT_FAILED'));
        }
        this.onError();
      };
      ws.onclose = () => {
        window.clearTimeout(timer);
        if (this.ws === ws) this.ws = null;
        if (!settled) {
          settled = true;
          reject(new Error('WS_CLOSED'));
        }
        this.onClose();
      };
    });
  }

  async send(data: Record<string, unknown>): Promise<void> {
    const ws = await this.ensureOpen();
    ws.send(JSON.stringify(data));
  }

  sendFast(data: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  close(): void {
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    }
  }
}
