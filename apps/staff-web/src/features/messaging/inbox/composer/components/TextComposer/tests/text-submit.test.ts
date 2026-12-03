import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllDrafts,
  getDraft,
  setDraft,
} from '@/features/messaging/inbox/composer/lib/draft-store';
import { textSubmit } from '@/features/messaging/inbox/composer/components/TextComposer/text-submit';

const PHONE = '+966500000001';
const links = { replyTo: 'm1', correctsId: undefined, editSession: undefined };

afterEach(() => clearAllDrafts());

describe('textSubmit', () => {
  it('sends the trimmed text with its links and empties the draft', () => {
    const draft = { text: ' hello ', failed: null };
    setDraft(PHONE, draft);
    const mutate = vi.fn();
    textSubmit({ phone: PHONE, draft, blocked: false, links, extras: undefined, mutate })();
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ phone: PHONE, text: 'hello', replyTo: 'm1' }),
    );
    expect(getDraft(PHONE).text).toBe('');
  });

  it('runs the extras submit hook and passes on what it returns', () => {
    const after = vi.fn();
    const draft = { text: 'hi', failed: null };
    const mutate = vi.fn();
    const extras = { onSubmit: () => after };
    textSubmit({ phone: PHONE, draft, blocked: false, links, extras, mutate })();
    expect(mutate).toHaveBeenCalledWith(expect.objectContaining({ after }));
  });

  it('sends nothing when blocked', () => {
    const draft = { text: 'hi', failed: null };
    setDraft(PHONE, draft);
    const mutate = vi.fn();
    textSubmit({ phone: PHONE, draft, blocked: true, links, extras: undefined, mutate })();
    expect(mutate).not.toHaveBeenCalled();
    expect(getDraft(PHONE).text).toBe('hi');
  });
});
