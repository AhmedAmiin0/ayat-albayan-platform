// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../../../core/http';
import { parsedCall } from '../../../../../core/http/testing/answering-call';
import { aLessonBook, aPdf } from '../../testing/lesson-book.builder';
import { useBookUpload } from '..';

const ticket = {
  book: aLessonBook(),
  upload: { bucket: 'b', path: 'p', token: 't', signed_url: 'https://x.test/p' },
};

const big = {
  name: 'big.pdf',
  size: 2 * 1024 * 1024,
  type: 'application/pdf',
  arrayBuffer: async () => new ArrayBuffer(0),
};

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

function setup(uploaded: () => unknown) {
  const api = parsedCall();
  api.onWrite((req) => (req.path.endsWith('/uploaded') ? uploaded() : ticket));
  const upload = vi.fn(async () => ({ error: null }));
  const hook = renderHook(() => useBookUpload({ call: api.call, upload, maxMb: 1 }), { wrapper });
  return { api, hook };
}

describe('useBookUpload', () => {
  it('refuses a file over the size setting without sending it', () => {
    const { api, hook } = setup(() => aLessonBook());
    act(() => hook.result.current.pick(big));
    expect(hook.result.current.state).toBe('too_large');
    expect(api.writes()).toEqual([]);
  });

  it('is processing once the PDF is uploaded', async () => {
    const { hook } = setup(() => aLessonBook());
    expect(hook.result.current.state).toBe('idle');
    act(() => hook.result.current.pick(aPdf()));
    await waitFor(() => expect(hook.result.current.state).toBe('processing'));
  });

  it('a library book, which no teacher holds yet, says where it went', async () => {
    const { hook } = setup(() => ({ ...aLessonBook(), audience: 'chosen' }));
    act(() => hook.result.current.pick(aPdf()));
    await waitFor(() => expect(hook.result.current.state).toBe('library'));
  });

  it('says when the stored file is not a PDF', async () => {
    const { hook } = setup(() => {
      throw new ApiError(400, { code: 'book_not_pdf' });
    });
    act(() => hook.result.current.pick(aPdf('scan.pdf')));
    await waitFor(() => expect(hook.result.current.state).toBe('not_pdf'));
  });

  it('a reset drops the last refusal and the last failure', async () => {
    const { hook } = setup(() => {
      throw new ApiError(400, { code: 'book_not_pdf' });
    });
    act(() => hook.result.current.pick(big));
    expect(hook.result.current.state).toBe('too_large');
    act(() => hook.result.current.reset());
    expect(hook.result.current.state).toBe('idle');
    act(() => hook.result.current.pick(aPdf('scan.pdf')));
    await waitFor(() => expect(hook.result.current.state).toBe('not_pdf'));
    act(() => hook.result.current.reset());
    await waitFor(() => expect(hook.result.current.state).toBe('idle'));
  });
});
