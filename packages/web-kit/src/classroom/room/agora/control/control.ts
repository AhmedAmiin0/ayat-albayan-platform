import {
  canGrantShare,
  canMute,
  ROOM_CONTROL_TOPIC,
  roomControlSchema,
  type AgoraPerson,
  type RoomControl,
} from '@ab/schedule';
import type { Control, ControlOptions } from './control.types';

type Heard<T extends RoomControl['t']> = Extract<RoomControl, { t: T }>;

const encode = (message: RoomControl): Uint8Array =>
  new TextEncoder().encode(JSON.stringify(message));

const decodeJson: (text: string) => unknown = JSON.parse;

function decode(payload: Uint8Array): RoomControl | null {
  try {
    return roomControlSchema.parse(decodeJson(new TextDecoder().decode(payload)));
  } catch {
    return null;
  }
}

export function createControl({ me, directory, send, mute }: ControlOptions): Control {
  const muted = async ({ to, source }: Heard<'mute'>, from: AgoraPerson): Promise<void> => {
    if (to === me.identity && canMute(from.role, me.role)) await mute(source);
  };
  /** Whether the person may share is the api's to say: every page asks it, their own too. */
  const granted = async ({ to }: Heard<'share'>, from: AgoraPerson): Promise<void> => {
    const role = to === me.identity ? me.role : (directory.byIdentity(to)?.role ?? null);
    if (canGrantShare(from.role, role)) await directory.refresh();
  };
  const obey = (message: RoomControl, from: AgoraPerson): Promise<void> =>
    message.t === 'mute' ? muted(message, from) : granted(message, from);

  return {
    send: async (message) => {
      // Everyone's page shows who may share; a mute is for its target alone.
      const to = message.t === 'mute' ? { to: [message.to] } : {};
      const said = send(encode(message), { topic: ROOM_CONTROL_TOPIC, ...to });
      if (message.t === 'share') void directory.refresh();
      await said;
    },
    hear: async (payload, from) => {
      const message = decode(payload);
      if (message) await obey(message, from);
    },
  };
}
