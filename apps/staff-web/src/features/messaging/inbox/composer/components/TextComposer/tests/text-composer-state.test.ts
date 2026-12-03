import { CORRECTION_PREFIX_ROOM, WA_TEXT_MAX } from '@ab/shared';
import { SEND_UNCONFIRMED } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import {
  boxAttrs,
  composerError,
  failedLine,
  isTooLong,
  localError,
} from '@/features/messaging/inbox/composer/components/TextComposer/text-composer-state';

describe('isTooLong', () => {
  it('holds a correction to a shorter limit', () => {
    const text = 'x'.repeat(WA_TEXT_MAX - CORRECTION_PREFIX_ROOM + 1);
    expect(isTooLong(text, false)).toBe(false);
    expect(isTooLong(text, true)).toBe(true);
  });
});

describe('failedLine', () => {
  const failed = { text: 'hi', id: 'r1', code: 'bad_request' };

  it('says why the same text failed', () => {
    expect(failedLine({ failed, text: 'hi ', pending: false })).toEqual(expect.any(String));
  });

  it('is silent while pending, for another text, or on a closed session', () => {
    expect(failedLine({ failed, text: 'hi', pending: true })).toBeNull();
    expect(failedLine({ failed, text: 'other', pending: false })).toBeNull();
    const closed = { ...failed, code: 'session_closed' };
    expect(failedLine({ failed: closed, text: 'hi', pending: false })).toBeNull();
    expect(failedLine({ failed: null, text: 'hi', pending: false })).toBeNull();
  });

  it('keeps an unanswered send for any text', () => {
    const pinned = { ...failed, code: SEND_UNCONFIRMED };
    expect(failedLine({ failed: pinned, text: 'other', pending: false })).not.toBeNull();
  });
});

describe('localError', () => {
  it('names a settled failure only', () => {
    const send = { isError: true, error: new Error('x') };
    expect(localError(send, false)).toEqual(expect.any(String));
    expect(localError(send, true)).toBeNull();
    expect(localError({ isError: false, error: null }, false)).toBeNull();
  });
});

describe('composerError', () => {
  it('puts too long first, then the stored failure, then the local one', () => {
    expect(composerError({ tooLong: true, failed: 'a', local: 'b' })).toBe(
      t.inbox.composer.tooLong,
    );
    expect(composerError({ tooLong: false, failed: 'a', local: 'b' })).toBe('a');
    expect(composerError({ tooLong: false, failed: null, local: 'b' })).toBe('b');
    expect(composerError({ tooLong: false, failed: null, local: null })).toBeNull();
  });
});

describe('boxAttrs', () => {
  it('points at the error only when there is one', () => {
    expect(boxAttrs({ error: 'e', errorId: 'id', desktop: true })).toEqual({
      'aria-invalid': true,
      'aria-describedby': 'id',
      placeholder: t.inbox.composer.placeholderDesktop,
    });
    expect(boxAttrs({ error: null, errorId: 'id', desktop: false })).toEqual({
      'aria-invalid': undefined,
      'aria-describedby': undefined,
      placeholder: t.inbox.composer.placeholder,
    });
  });
});
