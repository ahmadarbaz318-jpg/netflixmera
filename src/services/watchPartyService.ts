import type { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type WatchPartyEvent =
  | { type: 'reaction'; emoji: string; senderId: string; id: string }
  | {
      type: 'sync';
      action: 'play' | 'pause' | 'seek';
      currentTime?: number;
      senderId: string;
    }
  | {
      type: 'chat';
      id: string;
      senderId: string;
      nickname: string;
      text: string;
      timestamp: number;
    }
  | { type: 'episode'; episodeId: string; senderId: string }
  | { type: 'ping'; senderId: string; nickname?: string };

export interface WatchPartyConnection {
  transport: 'supabase' | 'local';
  send: (event: WatchPartyEvent) => void;
  close: () => void;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function createWatchPartyChannel(roomCode: string): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  try {
    return new BroadcastChannel(`campusstream_party_${roomCode}`);
  } catch {
    return null;
  }
}

/**
 * Connects to a Watch Party room using Supabase Realtime broadcast when configured,
 * while also broadcasting via BroadcastChannel for instant local multi-tab testing.
 */
export function connectWatchPartyRoom(
  roomCode: string,
  onEvent: (event: WatchPartyEvent) => void
): WatchPartyConnection {
  const normalizedCode = roomCode.trim().toUpperCase();
  const localChannel = createWatchPartyChannel(normalizedCode);

  if (localChannel) {
    localChannel.onmessage = (e) => {
      if (e.data && typeof e.data === 'object') {
        onEvent(e.data as WatchPartyEvent);
      }
    };
  }

  let realtimeChannel: RealtimeChannel | null = null;

  if (isSupabaseConfigured && supabase) {
    realtimeChannel = supabase
      .channel(`party_${normalizedCode}`, {
        config: {
          broadcast: { self: false },
        },
      })
      .on('broadcast', { event: 'party_event' }, ({ payload }) => {
        if (payload && typeof payload === 'object') {
          onEvent(payload as WatchPartyEvent);
        }
      })
      .subscribe();
  }

  return {
    transport: realtimeChannel ? 'supabase' : 'local',
    send: (event: WatchPartyEvent) => {
      try {
        localChannel?.postMessage(event);
      } catch {
        // Ignore BroadcastChannel errors
      }
      if (realtimeChannel) {
        void realtimeChannel.send({
          type: 'broadcast',
          event: 'party_event',
          payload: event,
        });
      }
    },
    close: () => {
      try {
        localChannel?.close();
      } catch {
        // Ignore close errors
      }
      if (realtimeChannel && supabase) {
        void supabase.removeChannel(realtimeChannel);
      }
    },
  };
}
