import { presenceTopic, trackSelf, watchPresence } from '@ab/client-core';
import { createClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ME = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

let sent: string[] = [];

/** An open socket that keeps what the real library sends. */
class SocketStub {
  readyState = 1;
  onopen: (() => void) | null = null;
  constructor() {
    queueMicrotask(() => this.onopen?.());
  }
  send(frame: string): void {
    sent.push(frame);
  }
  close(): void {
    this.readyState = 3;
  }
}

const openClient = () =>
  createClient('https://db.example.org', 'key', {
    auth: { persistSession: false, autoRefreshToken: false },
  });

const frames = (event: string, profileId: string) =>
  sent.filter(
    (f) => f.includes(`"${event}"`) && f.includes(`"realtime:${presenceTopic(profileId)}"`),
  );
const joined = (profileId: string) =>
  vi.waitFor(() => expect(frames('phx_join', profileId)).toHaveLength(1));

describe('presence in the words of the installed library', () => {
  let client: ReturnType<typeof openClient>;
  beforeEach(() => {
    sent = [];
    vi.stubGlobal('WebSocket', SocketStub);
    client = openClient();
  });
  afterEach(async () => {
    await client.removeAllChannels();
    vi.unstubAllGlobals();
  });

  // Without the flag Realtime skips the presence policy, and the private topic refuses the join.
  it('the join of the own topic asks for presence', async () => {
    trackSelf(client, ME);
    await joined(ME);
    const [join = '[]'] = frames('phx_join', ME);
    const config = { private: true, presence: { key: ME, enabled: true } };
    expect(JSON.parse(join)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ config: expect.objectContaining(config) }),
      ]),
    );
  });

  it('a list with the viewer in it joins the others and leaves the own topic alone', async () => {
    trackSelf(client, ME);
    await joined(ME);
    const stop = watchPresence(client, {
      profileIds: [ME, OTHER],
      selfId: ME,
      onChange: () => undefined,
    });
    await joined(OTHER);
    stop();
    await vi.waitFor(() => expect(frames('phx_leave', OTHER)).toHaveLength(1));
    expect(frames('phx_join', ME)).toHaveLength(1);
    expect(frames('phx_leave', ME)).toHaveLength(0);
  });
});
