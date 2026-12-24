import { once } from 'node:events';
import { connect, createServer, type Server, type Socket } from 'node:net';
import { onTestFinished } from 'vitest';

// Test helper (not a test): a door in front of the real store, so a test can take the store away
// without stopping a server that other tests use.

export interface StoreGate {
  url: string;
  /** Nobody gets in, and who was in is thrown out. */
  shut(): Promise<void>;
  /** Everybody gets in and nobody gets an answer. */
  silence(): void;
  open(): Promise<void>;
}

export async function storeGate(url: string): Promise<StoreGate> {
  const { hostname, port } = new URL(url);
  const door = new URL(url);
  door.hostname = '127.0.0.1';
  const sockets = new Set<Socket>();
  let silent = false;
  let server: Server | undefined;
  let own = 0;

  const enter = (client: Socket): void => {
    const store = connect(Number(port), hostname);
    for (const socket of [client, store]) {
      sockets.add(socket);
      socket.on('error', () => undefined);
      socket.on('close', () => (client.destroy(), store.destroy(), sockets.delete(socket)));
    }
    client.pipe(store);
    store.on('data', (answer) => (silent ? undefined : client.write(answer)));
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
  return { url: door.href, shut, open, silence: () => (silent = true) };
}
