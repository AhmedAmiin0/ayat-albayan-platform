import { z } from 'zod';
import type { MuteSource } from '@ab/schedule';
import type { LivekitApi } from './livekit-api';
import { ignoredAnswer, participantAnswer } from './livekit-twirp';

/** LiveKit's TrackSource as protojson names it, and as its number (CAMERA = 1, MICROPHONE = 2). */
const SOURCE: Record<MuteSource, { name: string; num: number }> = {
  camera: { name: 'CAMERA', num: 1 },
  microphone: { name: 'MICROPHONE', num: 2 },
};

interface MuteTrackInput {
  room: string;
  identity: string;
  source: MuteSource;
}

type Obj = Record<string, unknown>;
const trackSchema = z.object({ source: z.unknown(), sid: z.unknown() });
const tracksSchema = z.array(trackSchema.nullable().catch(null)).catch([]);

/** The sid of the participant's published track of `source`, or null when they publish none. */
export function trackSidOf(participant: Obj, source: MuteSource): string | null {
  const want = SOURCE[source];
  const tracks = tracksSchema.parse(participant.tracks);
  const hit = tracks.find((t) => t?.source === want.name || t?.source === want.num);
  return typeof hit?.sid === 'string' ? hit.sid : null;
}

/** 'none' when nothing of that source is published; the participant may unmute themselves. */
export async function muteTrack(api: LivekitApi, input: MuteTrackInput): Promise<'muted' | 'none'> {
  const grant = { roomAdmin: true, room: input.room };
  const who = { room: input.room, identity: input.identity };
  const getParticipant = { method: 'livekit.RoomService/GetParticipant', body: who, grant };
  const participant = await api.call(getParticipant, participantAnswer);
  const sid = trackSidOf(participant, input.source);
  if (sid === null) return 'none';
  const body = { room: input.room, identity: input.identity, track_sid: sid, muted: true };
  await api.call({ method: 'livekit.RoomService/MutePublishedTrack', body, grant }, ignoredAnswer);
  return 'muted';
}
