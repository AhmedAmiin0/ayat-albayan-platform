import type { z } from 'zod';
import type { Probe } from '@/modules/teaching/classroom/livekit/servers/room-servers.types';
import type { channelUsersSchema } from './agora-answers.schemas';
import { AgoraError } from './agora-error';

type Channel = z.output<typeof channelUsersSchema>['data'];

export const probeOf = ({ exists, people }: Channel): Probe => {
  const inside = people > 0 ? 'someone' : 'nobody';
  return exists ? inside : 'absent';
};

const SERVER_ERROR = 500;
/** Client-error codes that pass by themselves: a late request, too many calls. */
const PASSING: ReadonlySet<number> = new Set([408, 429]);

const refuses = ({ status }: AgoraError): boolean => status < SERVER_ERROR && !PASSING.has(status);

/** A failing server says nothing about the room; a key Agora refuses does not pass by itself. */
export const probeOfError = (e: unknown): Probe =>
  e instanceof AgoraError && refuses(e) ? 'refused' : 'unknown';
