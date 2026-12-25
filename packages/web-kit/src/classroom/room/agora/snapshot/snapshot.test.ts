import { describe, expect, it } from 'vitest';
import {
  snapshotOf,
  type OtherView,
  type OwnView,
} from '@ab/web-kit/classroom/room/agora/snapshot';
import { aPerson } from '@ab/web-kit/classroom/room/agora/testing/people.builder';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const me = (change: Partial<OwnView> = {}): OwnView => ({
  identity: 'teacher-1',
  role: 'teacher',
  person: aPerson(1, { role: 'teacher', name: 'هدى', share_allowed: true }),
  speaking: false,
  micOn: true,
  camera: 'cam-1',
  share: null,
  ...change,
});
const other = (change: Partial<OtherView> = {}): OtherView => ({
  person: aPerson(2, { name: 'سلمى' }),
  identity: 'guest-2',
  speaking: false,
  micOn: false,
  camera: '',
  screen: '',
  ...change,
});
const shot = (own: OwnView, ...others: OtherView[]) =>
  snapshotOf({ me: own, others, canPlayAudio: true });

describe('the snapshot of an Agora room', () => {
  it('has a camera tile for each person, mine first', () => {
    const { tiles, micOn, camOn } = shot(me({ speaking: true }), other());
    expect(tiles).toEqual([
      {
        key: 'teacher-1',
        identity: 'teacher-1',
        name: 'هدى',
        role: 'teacher',
        isLocal: true,
        kind: 'camera',
        speaking: true,
        micOn: true,
        hasVideo: true,
        videoRev: 'cam-1',
        isBoard: false,
        shareAllowed: true,
      },
      expect.objectContaining({
        key: 'guest-2',
        name: 'سلمى',
        hasVideo: false,
        shareAllowed: false,
      }),
    ]);
    expect([micOn, camOn]).toEqual([true, true]);
  });

  it('shows my own share once, as a screen or as a board', () => {
    const screen = shot(me({ share: { kind: 'screen', video: 's-1' } }));
    expect(screen.tiles.map((x) => [x.key, x.kind, x.videoRev, x.isBoard])).toEqual([
      ['teacher-1', 'camera', 'cam-1', false],
      ['teacher-1:screen', 'screen', 's-1', false],
    ]);
    expect([screen.shareOn, screen.boardShareOn]).toEqual([true, false]);
    const board = shot(me({ share: { kind: 'board', video: 's-1' } }));
    expect(board).toMatchObject({ shareOn: false, boardShareOn: true });
    expect(board.tiles[1]?.isBoard).toBe(true);
  });

  it('shows another person’s screen beside their camera, a board by its kind', () => {
    const board = other({ person: aPerson(2, { screen_kind: 'board' }), screen: 'v-9' });
    const { tiles } = shot(me(), other({ screen: 'v-8' }), board);
    expect(tiles.slice(1).map((x) => [x.kind, x.videoRev, x.isBoard])).toEqual([
      ['camera', '', false],
      ['screen', 'v-8', false],
      ['camera', '', false],
      ['screen', 'v-9', true],
    ]);
  });

  it('lights no ring for a closed microphone', () => {
    expect(shot(me(), other({ speaking: true })).tiles[1]?.speaking).toBe(false);
  });

  it('names a person the api has not named by the general guest name, with no role', () => {
    const { tiles } = shot(me(), other({ person: null, identity: 'agora-7' }));
    expect(tiles[1]).toMatchObject({
      identity: 'agora-7',
      name: t.classroom.roles.guest,
      role: null,
    });
  });

  it('names me by my role, and lets staff share, until the api answered', () => {
    const early = shot(me({ person: undefined }));
    expect(early.tiles[0]?.name).toBe(t.classroom.roles.teacher);
    expect(early.shareAllowed).toBe(true);
    expect(shot(me({ person: undefined, role: 'guest' })).shareAllowed).toBe(false);
    const granted = aPerson(1, { share_allowed: true });
    expect(shot(me({ person: granted, role: 'guest' })).shareAllowed).toBe(true);
  });
});
