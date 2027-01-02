import { once } from 'node:events';
import { connect, createServer, type Server, type Socket } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { onTestFinished } from 'vitest';

// Test helper (not a test): a door in front of the real store, so a test can take the store away
// without stopping a server that other tests use.

interface StoreGate {
  url: string;
  /** Nobody gets in, and who was in is thrown out. */
  shut(): Promise<void>;
  /** Everybody gets in and nobody gets an answer. */
  silence(): void;
  open(): Promise<void>;
  /** Connections that are open now. */
  inside(): number;
  /** Connections that came in since the test began. */
  visits(): number;
  /** The second INFO of every connection (the first is the connection's own) is answered late. */
  lateInfo(ms: number): void;
}

const INFO = /\$4\r\ninfo\r\n/gi;
const infosIn = (sent: Buffer): number => (sent.toString('latin1').match(INFO) ?? []).length;

export async function storeGate(url: string): Promise<StoreGate> {
  const { hostname, port } = new URL(url);
  const door = new URL(url);
  door.hostname = '127.0.0.1';
  const sockets = new Set<Socket>();
  const clients = new Set<Socket>();
  let silent = false;
  let lateMs = 0;
  let server: Server | undefined;
  let own = 0;
  let visits = 0;

  const enter = (client: Socket): void => {
    const store = connect(Number(port), hostname);
    for (const socket of [client, store]) {
      sockets.add(socket);
      socket.on('error', () => undefined);
      socket.on('close', () => (client.destroy(), store.destroy(), sockets.delete(socket)));
    }
    clients.add(client);
    visits += 1;
    client.on('close', () => clients.delete(client));
    let infos = 0;
    let answers: Promise<unknown> = Promise.resolve();
    client.on('data', (sent) => {
      const before = infos;
      infos += infosIn(sent);
      if (before < 2 && infos >= 2) answers = sleep(lateMs);
      store.write(sent);
    });
    store.on('data', (answer) => {
      answers = answers.then(() => silent || client.write(answer));
    });
  };
  const throwOut = (): void => {
    for (const socket of sockets) socket.destroy();
  };
  const open = async (): Promise<void> => {
    silent = false;
    throwOut();
    if (server) return;
    server = createServer(enter).listen(own, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    own = typeof address === 'object' && address ? address.port : own;
  };
  const shut = async (): Promise<void> => {
    if (!server) return;
    const closed = once(server.close(), 'close');
    server = undefined;
    throwOut();
    await closed;
  };
  await open();
  onTestFinished(shut);
  door.port = String(own);
  return {
    url: door.href,
    shut,
    open,
    inside: () => clients.size,
    visits: () => visits,
    silence: () => (silent = true),
    lateInfo: (ms) => (lateMs = ms),
  };
}
