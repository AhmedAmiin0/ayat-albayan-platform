import { describe, expect, it, vi } from 'vitest';
import { watchOwnMutes } from '@ab/web-kit/classroom/room/livekit/own-media/own-mutes';
import { fakeRoom } from './fake-room.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);

const ME = { isLocal: true };

/** A room whose own mutes are watched, and what each side was told. */
function watched() {
  const { room, emit, publish } = fakeRoom();
  const mutes = watchOwnMutes(room);
  const staff = vi.fn();
  const lost = vi.fn();
  const offStaff = mutes.onStaff(staff);
  mutes.onLost(lost);
  return { mutes, emit, publish, staff, lost, offStaff };
}

describe('watchOwnMutes', () => {
  it('a mute the server made is the staff’s: microphone or camera', () => {
    const { emit, staff, lost } = watched();
    emit('trackMuted', { source: 'microphone' }, ME);
    emit('trackMuted', { source: 'camera' }, ME);
    expect(staff.mock.calls).toEqual([[{ source: 'microphone' }], [{ source: 'camera' }]]);
    expect(lost).not.toHaveBeenCalled();
  });

  it.each([
    ['camera', 'cam'],
    ['microphone', 'mic'],
  ])(
    'a %s that ended on this device and was muted for it is lost, nobody’s act',
    (source, device) => {
      const { emit, publish, staff, lost } = watched();
      const track = publish(source);
      track.emit('ended');
      emit('trackMuted', { source }, ME);
      expect(lost.mock.calls).toEqual([[device]]);
      expect(staff).not.toHaveBeenCalled();
    },
  );

  it('one that ended and opened again is as before: the next mute is the staff’s', () => {
    const { emit, publish, staff, lost } = watched();
    const track = publish('camera');
    track.emit('ended');
    track.emit('restarted');
    emit('trackMuted', { source: 'camera' }, ME);
    expect(staff).toHaveBeenCalledOnce();
    expect(lost).not.toHaveBeenCalled();
  });

  it('ignores someone else’s mute, a screen share, and my own press', async () => {
    const { mutes, emit, staff, offStaff } = watched();
    emit('trackMuted', { source: 'microphone' }, { isLocal: false });
    emit('trackMuted', { source: 'screen_share' }, ME);
    await mutes.self('mic', async () => emit('trackMuted', { source: 'microphone' }, ME));
    expect(staff).not.toHaveBeenCalled();
    offStaff();
    emit('trackMuted', { source: 'microphone' }, ME);
    expect(staff).not.toHaveBeenCalled();
  });

  it('a microphone still waiting for its question hides nothing of the camera', async () => {
    const { mutes, emit, publish, staff, lost } = watched();
    let answer: () => void = () => undefined;
    const waiting = mutes.self('mic', () => new Promise<void>((ok) => void (answer = ok)));
    emit('trackMuted', { source: 'camera' }, ME);
    expect(staff).toHaveBeenCalledWith({ source: 'camera' });
    publish('camera').emit('ended');
    emit('trackMuted', { source: 'camera' }, ME);
    expect(lost).toHaveBeenCalledWith('cam');
    answer();
    await waiting;
  });

  it('a press that fails still ends its own window', async () => {
    const { mutes, emit, staff } = watched();
    await expect(mutes.self('mic', () => Promise.reject(new Error('denied')))).rejects.toThrow(
      'denied',
    );
    emit('trackMuted', { source: 'microphone' }, ME);
    expect(staff).toHaveBeenCalledOnce();
  });
});
