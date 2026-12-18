import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectVideo, createVideoStore, type VideoSender } from '../..';
import { fakePort } from './fake-port';

const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };
const teacher: VideoSender = { identity: 't', role: 'teacher' };
const admin: VideoSender = { identity: 'a', role: 'admin' };
const guest: VideoSender = { identity: 'g', role: 'guest' };
const guardian: VideoSender = { identity: 'p', role: 'guardian' };

let now = 0;
const clock = () => now;

beforeEach(() => {
  vi.useFakeTimers();
  now = 0;
});
afterEach(() => vi.useRealTimers());

describe('connectVideo: late joiners', () => {
  it('a newcomer asks once; the teacher answers it with the second the room is at', () => {
    const late = fakePort([teacher]);
    connectVideo(createVideoStore(guest, clock), late.port);
    expect(late.sent).toEqual([{ msg: { t: 'sync-request' }, to: undefined }]);
    const room = fakePort([guest]);
    const store = createVideoStore(teacher, clock);
    connectVideo(store, room.port);
    store.open(YT);
    now = 7_000;
    room.hear({ t: 'sync-request' }, guest);
    expect(room.sent.at(-1)).toEqual({
      msg: { t: 'sync', s: YT, pos: 7, on: true, st: false },
      to: ['g'],
    });
  });

  it('a guardian, who cannot ask, gets the video when it joins', () => {
    const room = fakePort([]);
    const store = createVideoStore(teacher, clock);
    connectVideo(store, room.port);
    store.open(YT);
    room.presence('joined', guardian);
    expect(room.sent.at(-1)).toMatchObject({ msg: { t: 'sync', s: YT }, to: ['p'] });
  });

  it('a leader alone asks nobody', () => {
    const room = fakePort([guardian]);
    connectVideo(createVideoStore(teacher, clock), room.port);
    expect(room.sent).toEqual([]);
  });
});

describe('connectVideo: the teacher reloads mid-video', () => {
  it('takes the video from the student who opened it', () => {
    const room = fakePort([guest]);
    const store = createVideoStore(teacher, clock);
    connectVideo(store, room.port);
    room.hear({ t: 'sync', s: YT, pos: 40, on: true, st: true }, guest);
    vi.advanceTimersByTime(6_000);
    // The student's word shows the video but never sets the teacher's permission.
    expect(store.state.getState()).toMatchObject({ source: YT, owner: 'g', studentPerm: false });
  });

  it('ignores a student’s sync it did not ask for', () => {
    const room = fakePort([admin]);
    const store = createVideoStore(teacher, clock);
    connectVideo(store, room.port);
    vi.advanceTimersByTime(6_000);
    room.hear({ t: 'sync', s: YT, pos: 0, on: true, st: true }, guest);
    expect(store.state.getState()).toMatchObject({ source: null, studentPerm: false });
  });

  it('takes it from another leader', () => {
    const room = fakePort([admin]);
    const store = createVideoStore(teacher, clock);
    connectVideo(store, room.port);
    room.hear({ t: 'sync', s: YT, pos: 40, on: false, st: false }, admin);
    vi.advanceTimersByTime(6_000);
    expect(store.state.getState().source).toEqual(YT);
  });

  it('with no answer in 5 s, the stage clears what it still showed', () => {
    const store = createVideoStore(teacher, clock);
    const before = connectVideo(store, fakePort([]).port);
    store.open(YT);
    before();
    connectVideo(store, fakePort([admin]).port);
    vi.advanceTimersByTime(4_900);
    expect(store.state.getState().source).toEqual(YT);
    vi.advanceTimersByTime(200);
    expect(store.state.getState().source).toBeNull();
  });

  it('a video opened while it waits stays', () => {
    const room = fakePort([admin]);
    const store = createVideoStore(teacher, clock);
    connectVideo(store, room.port);
    room.hear({ t: 'open', s: YT, pos: 0 }, admin);
    vi.advanceTimersByTime(6_000);
    expect(store.state.getState().source).toEqual(YT);
  });
});

describe('connectVideo: in time and out', () => {
  it('the opener ticks every 10 s while playing, not while paused', () => {
    const room = fakePort([guest]);
    const store = createVideoStore(teacher, clock);
    connectVideo(store, room.port);
    store.open(YT);
    now = 10_000;
    vi.advanceTimersByTime(10_000);
    expect(room.sent.at(-1)?.msg).toEqual({ t: 'tick', pos: 10, on: true });
    store.pause(12);
    const count = room.sent.length;
    vi.advanceTimersByTime(10_000);
    expect(room.sent).toHaveLength(count);
  });

  it('when the opener leaves, the leaders hold the video and the teacher ticks', () => {
    const room = fakePort([guest]);
    const store = createVideoStore(teacher, clock);
    connectVideo(store, room.port);
    store.setStudentPerm(true);
    room.hear({ t: 'open', s: YT, pos: 0 }, guest);
    room.presence('left', guest);
    expect(store.state.getState()).toMatchObject({ owner: null, ownerLeads: true });
    vi.advanceTimersByTime(10_000);
    expect(room.sent.at(-1)?.msg.t).toBe('tick');
  });

  it('own actions go out once; the disconnect stops everything', () => {
    const room = fakePort([guest]);
    const store = createVideoStore(teacher, clock);
    const off = connectVideo(store, room.port);
    store.open(YT);
    store.play(0);
    expect(room.sent.filter((s) => s.msg.t === 'play')).toHaveLength(0);
    off();
    store.stop();
    expect(room.sent.at(-1)?.msg.t).toBe('open');
  });
});
