// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { parsedCall } from '../../../../../core/http/testing/answering-call';
import { aLessonBook, aPdf } from '../../testing/lesson-book.builder';
import { useBookUpload } from '..';

const V = 'c'.repeat(64);
const ticket = {
  book: aLessonBook(),
  upload: { bucket: 'b', path: 'p', token: 't', signed_url: 'https://x.test/p' },
};

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function setup(
  sha256: (bytes: ArrayBuffer, onProgress?: (done: number) => void) => Promise<string>,
) {
  const api = parsedCall();
  api.onWrite((req) => (req.path.endsWith('/uploaded') ? aLessonBook() : ticket));
  const stored = deferred<{ error: null }>();
  const upload = vi.fn(() => stored.promise);
  const input = { call: api.call, upload, maxMb: 1, sha256 };
  const hook = renderHook(() => useBookUpload(input), { wrapper });
  return { api, hook, stored, upload };
}

describe('useBookUpload on a phone: checks, hash, upload', () => {
  it('refuses a file that is not a PDF before reading or sending it', () => {
    const { api, hook } = setup(vi.fn());
    const read = vi.fn(async () => new ArrayBuffer(4));
    act(() =>
      hook.result.current.pick({
        name: 'notes.txt',
        size: 4,
        type: 'text/plain',
        arrayBuffer: read,
      }),
    );
    expect(hook.result.current.state).toBe('not_pdf');
    expect(read).not.toHaveBeenCalled();
    expect(api.writes()).toEqual([]);
  });

  it('never reads the bytes of a file over the size setting', () => {
    const { hook } = setup(vi.fn());
    const read = vi.fn(async () => new ArrayBuffer(0));
    const big = {
      name: 'big.pdf',
      size: 2 * 1024 * 1024,
      type: 'application/pdf',
      arrayBuffer: read,
    };
    act(() => hook.result.current.pick(big));
    expect(hook.result.current.state).toBe('too_large');
    expect(read).not.toHaveBeenCalled();
  });

  it('hashes with the given digest and shows its progress, then uploads', async () => {
    const hashed = deferred<string>();
    const sha256 = vi.fn((_bytes: ArrayBuffer, onProgress?: (done: number) => void) => {
      onProgress?.(0.5);
      return hashed.promise;
    });
    const { api, hook, stored } = setup(sha256);
    act(() => hook.result.current.pick(aPdf()));
    await waitFor(() => expect(hook.result.current.state).toBe('hashing'));
    expect(hook.result.current.progress).toBe(0.5);
    hashed.resolve(V);
    await waitFor(() => expect(hook.result.current.state).toBe('busy'));
    expect(api.writes()[0]).toMatchObject({ body: { version: V } });
    stored.resolve({ error: null });
    await waitFor(() => expect(hook.result.current.state).toBe('processing'));
  });

  it('a new pick after a refusal starts again', async () => {
    const { hook, stored } = setup(async () => V);
    const txt = {
      name: 'a.txt',
      size: 1,
      type: 'text/plain',
      arrayBuffer: async () => new ArrayBuffer(1),
    };
    act(() => hook.result.current.pick(txt));
    act(() => hook.result.current.pick(aPdf()));
    stored.resolve({ error: null });
    await waitFor(() => expect(hook.result.current.state).toBe('processing'));
  });
});
