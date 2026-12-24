import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, one } from '@/common/db/errors';
import {
  type RoomServer,
  roomServerSchema,
  type RoomServerState,
  roomServerStateSchema,
} from './room-server.schemas';
import type { CloudSession, RoomJoin } from './room-servers.types';

/** Which server each room is on; LiveKit Cloud's tokens and stays (migration 20261229000700). */
@Injectable()
export class RoomServerRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async state({ room, person }: RoomJoin): Promise<RoomServerState> {
    const asked = { p_room: room, p_person: person };
    return roomServerStateSchema.parse(one(await this.db.rpc('room_server_state', asked).single()));
  }

  async serverOf(room: string): Promise<RoomServer | null> {
    const row = maybe(
      await this.db.from('room_servers').select('server').eq('room', room).maybeSingle(),
    );
    return row ? roomServerSchema.parse(row.server) : null;
  }

  /** The first join wins: two at once both get the server that was stored. */
  async pin(room: string, server: RoomServer): Promise<RoomServer> {
    const row = { room, server };
    const once = { onConflict: 'room', ignoreDuplicates: true };
    done(await this.db.from('room_servers').upsert(row, once));
    return (await this.serverOf(room)) ?? server;
  }

  async moveToLocal(room: string): Promise<void> {
    done(await this.db.from('room_servers').update({ server: 'local' }).eq('room', room));
  }

  async tokenGiven({ room, person }: RoomJoin): Promise<void> {
    done(await this.db.from('livekit_cloud_tokens').insert({ room, person }));
  }

  /** Written once per stay: LiveKit may send an event again, or a leave before its join. */
  async opened(s: CloudSession): Promise<void> {
    const row = { sid: s.sid, room: s.room, joined_at: s.joinedAt };
    const once = { onConflict: 'sid', ignoreDuplicates: true };
    done(await this.db.from('livekit_cloud_sessions').upsert(row, once));
  }

  async closed(sid: string, at: string): Promise<void> {
    done(await this.sessions().update({ left_at: at }).eq('sid', sid).is('left_at', null));
  }

  /** room_finished: nobody is left, so a stay whose leave was lost ends here. */
  async closeRoom(room: string, at: string): Promise<void> {
    const open = this.sessions().update({ left_at: at }).eq('room', room).is('left_at', null);
    done(await open.lte('joined_at', at));
  }

  private sessions() {
    return this.db.from('livekit_cloud_sessions');
  }
}
