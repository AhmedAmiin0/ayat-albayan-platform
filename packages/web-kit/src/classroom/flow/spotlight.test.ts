import { describe, expect, it } from 'vitest';
import { tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { isAlone, ownTile, roomLayout } from './spotlight';

const me = tile({ key: 'me', isLocal: true });
const teacher = tile({ key: 'fatima', role: 'teacher' });
const assistant = tile({ key: 'maryam', role: 'assistant' });
const screen = tile({ key: 'fatima:screen', role: 'teacher', kind: 'screen' });
const FAMILY = { spotlight: true, focused: null };
const STAFF = { spotlight: false, focused: null };

describe('roomLayout', () => {
  it('puts the teacher on the stage for the family, everyone else in the strip', () => {
    const layout = roomLayout([me, teacher, assistant], false, FAMILY);
    expect(layout).toEqual({ mode: 'stage', board: false, stage: teacher, strip: [me, assistant] });
  });

  it('keeps the even grid for staff, and without a teacher', () => {
    expect(roomLayout([me, teacher], false, STAFF).mode).toBe('grid');
    expect(roomLayout([me, assistant], false, FAMILY).mode).toBe('grid');
  });

  it('lets a shared screen or the board win over the teacher', () => {
    const shared = roomLayout([me, teacher, screen], false, FAMILY);
    expect(shared.mode === 'stage' && shared.stage).toBe(screen);
    expect(roomLayout([me, teacher], true, FAMILY)).toMatchObject({ mode: 'stage', board: true });
  });

  it('leaves a lone teacher tile (a staff preview) in the grid', () => {
    expect(roomLayout([teacher], false, FAMILY).mode).toBe('grid');
  });
});

describe('roomLayout: big view', () => {
  it('puts the tile this viewer tapped on the stage, over the grid', () => {
    const layout = roomLayout([me, teacher, assistant], false, { spotlight: false, focused: 'me' });
    expect(layout).toEqual({ mode: 'stage', board: false, stage: me, strip: [teacher, assistant] });
  });

  it('wins over a shared screen, the board and the video while chosen', () => {
    const view = { spotlight: true, focused: 'maryam' };
    expect(roomLayout([me, teacher, screen, assistant], true, view)).toMatchObject({
      stage: assistant,
      strip: [me, teacher, screen],
    });
  });

  it('a shared screen or the board still wins when nothing is focused', () => {
    const none = { spotlight: false, focused: null };
    expect(roomLayout([me, screen], false, none)).toMatchObject({ stage: screen });
    expect(roomLayout([me, teacher], true, none)).toMatchObject({ board: true });
  });

  it('forgets a focus whose tile left', () => {
    expect(roomLayout([me, teacher], false, { spotlight: false, focused: 'gone' }).mode).toBe(
      'grid',
    );
  });
});

describe('isAlone', () => {
  it('is true with only one’s own camera, false once anyone else is in', () => {
    expect(isAlone([me])).toBe(true);
    expect(isAlone([])).toBe(true);
    expect(isAlone([me, assistant])).toBe(false);
  });
});

describe('ownTile', () => {
  it("finds one's own camera wherever it sits, and nothing before it is there", () => {
    expect(ownTile([teacher, me])).toBe(me);
    expect(ownTile([teacher, assistant])).toBeUndefined();
    expect(ownTile([])).toBeUndefined();
  });
});
