import { describe, expect, it, vi } from 'vitest';
import { loading, TOKEN, URL } from './loading-room.fixture';

describe('lazyRoom: once the SDK is here', () => {
  it('passes a tap on in the same tick, while the browser still counts it as a tap', async () => {
    const { room, client, arrive } = loading();
    arrive();
    await room.connect(URL, TOKEN);
    void room.setShare(true);
    void room.startAudio();
    expect(client.setShare).toHaveBeenCalledWith(true);
    expect(client.startAudio).toHaveBeenCalledOnce();
  });

  it('hands every other call to the engine, and stops telling a listener that left', async () => {
    const { room, client, arrive } = loading();
    arrive();
    await room.connect(URL, TOKEN);
    const bytes = new Uint8Array([7]);
    await room.setCamera(true);
    await room.setBoardTrack(null);
    await room.sendData(bytes, { topic: 'board' });
    expect(client.setCamera).toHaveBeenCalledWith(true);
    expect(client.setBoardTrack).toHaveBeenCalledWith(null);
    expect(client.sendData).toHaveBeenCalledWith(bytes, { topic: 'board' });
    const gone = vi.fn();
    room.subscribe(gone)();
    client.push({ status: 'reconnecting' });
    expect(gone).not.toHaveBeenCalled();
    expect(room.snapshot().status).toBe('reconnecting');
    room.disconnect();
    expect(client.disconnect).toHaveBeenCalledOnce();
  });

  it('shows and hides a tile through the engine', async () => {
    const { room, client, arrive } = loading();
    const detach = vi.fn();
    const attach = vi.spyOn(client, 'attachVideo').mockReturnValue(detach);
    const el = document.createElement('video');
    expect(room.attachVideo('sara', el)).toBeTypeOf('function');
    expect(attach).not.toHaveBeenCalled();
    arrive();
    await room.connect(URL, TOKEN);
    room.attachVideo('sara', el)();
    expect(attach).toHaveBeenCalledWith('sara', el);
    expect(detach).toHaveBeenCalledOnce();
  });
});
