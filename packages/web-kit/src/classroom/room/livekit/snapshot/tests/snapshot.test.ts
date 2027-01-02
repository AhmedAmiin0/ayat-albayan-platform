import { describe, expect, it } from 'vitest';
import {
  snapshotOf,
  tilesOf,
  type ParticipantLike,
  type PublicationLike,
} from '@ab/web-kit/classroom/room/livekit/snapshot/snapshot';

const pub = (source: string, sid: string, isMuted = false): PublicationLike => ({
  source,
  isMuted,
  track: { sid, mediaStreamTrack: { id: `m-${sid}` } },
});

function person(
  identity: string,
  pubs: PublicationLike[],
  o: Partial<ParticipantLike> = {},
): ParticipantLike {
  return {
    identity,
    name: identity.toUpperCase(),
    isLocal: false,
    isSpeaking: false,
    isMicrophoneEnabled: true,
    isCameraEnabled: pubs.some((p) => p.source === 'camera'),
    isScreenShareEnabled: pubs.some((p) => p.source === 'screen_share'),
    trackPublications: new Map(pubs.map((p, i) => [String(i), p])),
    ...o,
  };
}

describe('snapshotOf', () => {
  const me = person('me', [pub('camera', 'c1')], { isLocal: true });
  const room = (remotes: ParticipantLike[], canPlaybackAudio = true) => ({
    localParticipant: me,
    remoteParticipants: new Map(remotes.map((r) => [r.identity, r])),
    canPlaybackAudio,
  });

  it('mirrors one’s own front camera alone', () => {
    const side = (identity: string, facingMode?: string, isLocal = true) => {
      const camera = pub('camera', 'c');
      const track = { mediaStreamTrack: { id: 'm', getSettings: () => ({ facingMode }) } };
      return person(identity, [{ ...camera, track }], { isLocal });
    };
    const mirrored = (p: ParticipantLike) => tilesOf(p, new Set()).map((x) => [x.kind, x.mirrored]);
    expect(mirrored(side('me', 'user'))).toEqual([['camera', true]]);
    expect(mirrored(side('me'))).toEqual([['camera', true]]);
    expect(mirrored(side('me', 'environment'))).toEqual([['camera', false]]);
    expect(mirrored(side('ali', 'user', false))).toEqual([['camera', false]]);
    const sharing = person('me', [pub('screen_share', 's')], { isLocal: true });
    expect(mirrored(sharing)).toEqual([
      ['camera', true],
      ['screen', false],
    ]);
  });

  it('has a camera tile per person, the local one first, with names and video state', () => {
    const s = snapshotOf(room([person('ali', [])]), 'connected', new Set());
    expect(s.tiles.map((x) => [x.key, x.name, x.hasVideo, x.isLocal])).toEqual([
      ['me', 'ME', true, true],
      ['ali', 'ALI', false, false],
    ]);
    expect(s.camOn).toBe(true);
    expect(s.status).toBe('connected');
  });

  it('a muted camera shows no video', () => {
    const s = snapshotOf(
      room([person('ali', [pub('camera', 'c2', true)])]),
      'connected',
      new Set(),
    );
    expect(s.tiles[1]?.hasVideo).toBe(false);
  });

  it('flags the active speakers, from the speaker list or the participant', () => {
    const s = snapshotOf(
      room([person('ali', []), person('sara', [], { isSpeaking: true })]),
      'connected',
      new Set(['ali']),
    );
    expect(s.tiles.filter((x) => x.speaking).map((x) => x.key)).toEqual(['ali', 'sara']);
  });

  it('a shared screen gets its own tile; the audio-blocked flag passes through', () => {
    const s = snapshotOf(
      room([person('ali', [pub('screen_share', 's1')])], false),
      'connected',
      new Set(),
    );
    expect(s.tiles.map((x) => x.key)).toEqual(['me', 'ali', 'ali:screen']);
    expect(s.tiles[2]).toMatchObject({ kind: 'screen', hasVideo: true, videoRev: 's1' });
    expect(s.canPlayAudio).toBe(false);
  });
});
