import type { Room } from 'livekit-client';

type LiveKitEngine = Room['engine'];

interface Engine extends Pick<LiveKitEngine, 'negotiate'> {
  client: Pick<LiveKitEngine['client'], 'onLeave' | 'sendLeave'>;
}

/** Settles once the app's timers run, so never while Android shows another window over it. */
const awake = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Two steps of livekit-client 2.22 that end a healthy lesson on a phone:
 * - A negotiation has 15 s on a plain timer. One that starts under another window (someone joins or
 *   leaves while the student reads the screen share's permission box) is overdue on the way back,
 *   and LiveKit gives the connection up. Here it starts once the app is awake.
 * - LiveKit reconnects by leaving and joining again, and the server answers that leave. A phone is
 *   slow to close the old connection, so the answer still arrives and reads as «the room closed».
 *   Here nobody listens for it: the new join registers its own listener.
 */
export function steadyEngine(engine: Engine): void {
  const { client } = engine;
  const negotiate = engine.negotiate.bind(engine);
  const sendLeave = client.sendLeave.bind(client);
  Object.assign(engine, { negotiate: () => awake().then(negotiate) });
  Object.assign(client, {
    sendLeave: () => {
      Object.assign(client, { onLeave: undefined });
      return sendLeave();
    },
  });
}
