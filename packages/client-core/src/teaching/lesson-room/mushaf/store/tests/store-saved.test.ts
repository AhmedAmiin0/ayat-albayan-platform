import { describe, expect, it } from 'vitest';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { memoryMushafStorage } from '../../testing/mushaf-storage.fake';
import { forgetSavedMushaf } from '../mushaf-saved';
import { createMushafStore } from '../mushaf-store';

const KEY = 'lesson-L1';

describe('mushaf store: the leader page survives a reload', () => {
  it('a new store of the same room starts from the saved marks, shades and switches', () => {
    const storage = memoryMushafStorage();
    const before = createMushafStore(TEACHER, 1, { key: KEY, storage });
    before.open(40);
    before.mark('2:255:1', 'mistake');
    before.shade('2:255', true);
    before.setFollow(true);
    before.setStudentPerm(true);
    before.point('2:255:2');
    const after = createMushafStore({ ...TEACHER, identity: 'teacher-2' }, 1, { key: KEY, storage });
    expect(after.state.getState()).toMatchObject({
      open: true,
      page: 40,
      follow: true,
      studentPerm: true,
      marks: { '2:255:1': 'mistake' },
      shades: { '2:255': true },
      pointers: {},
      local: { browsing: false, browsePage: 40 },
    });
  });

  it('keeps only the page state, never pointers or the last mark', () => {
    const storage = memoryMushafStorage();
    const mushaf = createMushafStore(TEACHER, 1, { key: KEY, storage });
    mushaf.mark('1:1:1', 'note');
    mushaf.point('1:1:2');
    const saved = storage.read(`mushaf:${KEY}`) ?? '';
    expect(saved).not.toContain('pointers');
    expect(saved).not.toContain('lastMark');
    expect(saved).not.toContain('local');
  });

  it('another room starts empty, and so does a broken or foreign saved value', () => {
    const storage = memoryMushafStorage();
    createMushafStore(TEACHER, 1, { key: KEY, storage }).mark('1:1:1', 'note');
    expect(createMushafStore(TEACHER, 1, { key: 'lesson-L2', storage }).state.getState().marks)
      .toEqual({});
    storage.write(`mushaf:${KEY}`, '{"state":{"marks":{"9:999:1":"x"}},"version":0}');
    expect(createMushafStore(TEACHER, 1, { key: KEY, storage }).state.getState().marks).toEqual({});
    storage.write(`mushaf:${KEY}`, 'not json');
    expect(createMushafStore(TEACHER, 1, { key: KEY, storage }).state.getState().marks).toEqual({});
  });

  it('a student never saves the page (only a leader is the source of truth)', () => {
    const storage = memoryMushafStorage();
    const mushaf = createMushafStore(STUDENT, 1, { key: KEY, storage });
    mushaf.receive({ t: 'mark', w: '1:1:1', k: 'note' }, TEACHER);
    expect(storage.read(`mushaf:${KEY}`)).toBeNull();
  });

  it('forgets the saved page when the room ends', () => {
    const storage = memoryMushafStorage();
    const mushaf = createMushafStore(TEACHER, 1, { key: KEY, storage });
    mushaf.mark('1:1:1', 'note');
    mushaf.forgetSaved();
    expect(storage.read(`mushaf:${KEY}`)).toBeNull();
  });
});

describe('forgetSavedMushaf', () => {
  it("drops a room's saved page without its store, and leaves other rooms", () => {
    const storage = memoryMushafStorage();
    createMushafStore(TEACHER, 1, { key: KEY, storage }).mark('1:1:1', 'note');
    createMushafStore(TEACHER, 1, { key: 'other', storage }).mark('1:1:1', 'note');
    forgetSavedMushaf({ key: KEY, storage });
    expect(storage.read(`mushaf:${KEY}`)).toBeNull();
    expect(storage.read('mushaf:other')).not.toBeNull();
  });
});
