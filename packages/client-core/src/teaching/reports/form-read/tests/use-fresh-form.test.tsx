// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, queryOptions, useMutation } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { DRAFT_SAVES } from '../../../report-draft';
import { useFreshForm } from '../use-fresh-form';

const settle = (run: () => void) =>
  act(async () => {
    run();
    await new Promise((done) => setTimeout(done, 5));
  });

function page(cached?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });
  if (cached) client.setQueryData(['form', 'l-1'], cached);
  const reads: { answer: (text: string) => void; refuse: (error: Error) => void }[] = [];
  const options = (lesson: string) =>
    queryOptions({
      queryKey: ['form', lesson],
      queryFn: () => new Promise<string>((answer, refuse) => reads.push({ answer, refuse })),
      retry: false,
    });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const saving = renderHook(
    () =>
      useMutation({
        mutationKey: DRAFT_SAVES,
        mutationFn: (save: Promise<string>) => save,
        onSuccess: (text) => client.setQueryData(['form', 'l-1'], text),
      }),
    { wrapper },
  );
  const open = () =>
    renderHook((lesson: string) => useFreshForm(options(lesson)), {
      wrapper,
      initialProps: 'l-1',
    });
  return { client, reads, saving, open };
}

describe('useFreshForm: a form starts from the read of its own opening', () => {
  it('a copy read before is not shown, however fresh, until this opening has read', async () => {
    const { reads, open } = page('old');
    const { result } = open();
    expect(result.current).toMatchObject({ data: undefined, failed: false });
    expect(reads).toHaveLength(1);
    await settle(() => reads[0]?.answer('new'));
    expect(result.current.data).toBe('new');
  });

  it('a save still on its way from the last opening is waited for', async () => {
    const { reads, saving, open } = page('old');
    let saved: (text: string) => void = () => undefined;
    await settle(() => saving.result.current.mutate(new Promise((done) => (saved = done))));
    const { result } = open();
    await settle(() => reads[0]?.answer('old'));
    expect(result.current.data).toBeUndefined();
    await settle(() => saved('the last words'));
    expect(result.current.data).toBe('the last words');
  });

  it('once open it stays open: its own saves, a later read and a failed one close nothing', async () => {
    const { client, reads, saving, open } = page();
    const { result } = open();
    await settle(() => reads[0]?.answer('a'));
    await settle(() => saving.result.current.mutate(new Promise(() => undefined)));
    expect(result.current.data).toBe('a');
    await settle(() => void client.invalidateQueries());
    expect(result.current.data).toBe('a');
    await settle(() => reads[1]?.refuse(new Error('offline')));
    expect(result.current).toMatchObject({ data: 'a', failed: false });
  });

  it('a failed opening says so instead of showing the old copy; a retry opens it', async () => {
    const { reads, open } = page('old');
    const { result } = open();
    await settle(() => reads[0]?.refuse(new Error('offline')));
    expect(result.current).toMatchObject({ data: undefined, failed: true });
    expect(result.current.error?.message).toBe('offline');
    await settle(result.current.retry);
    await settle(() => reads[1]?.answer('new'));
    expect(result.current).toMatchObject({ data: 'new', failed: false });
  });

  it('another lesson in the same page waits for its own read', async () => {
    const { client, reads, open } = page();
    client.setQueryData(['form', 'l-2'], 'old two');
    const { result, rerender } = open();
    await settle(() => reads[0]?.answer('one'));
    rerender('l-2');
    expect(result.current.data).toBeUndefined();
    await settle(() => reads[1]?.answer('two'));
    expect(result.current.data).toBe('two');
  });
});
