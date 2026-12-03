import { t } from '@ab/web-kit';
import { describe, expect, it, vi } from 'vitest';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import {
  fillOf,
  isRestricted,
  lessonError,
  missingShown,
  sendDisabled,
  submitLabel,
} from '@/features/messaging/inbox/composer/components/TemplateComposer/template-composer-view';

describe('isRestricted', () => {
  it('restricts staff modes, and a known admin-inbox user without the permissions', () => {
    expect(isRestricted({ staff: true, known: false, sendsAll: true })).toBe(true);
    expect(isRestricted({ staff: false, known: true, sendsAll: false })).toBe(true);
    expect(isRestricted({ staff: false, known: false, sendsAll: false })).toBe(false);
    expect(isRestricted({ staff: false, known: true, sendsAll: true })).toBe(false);
  });
});

describe('fillOf', () => {
  it('starts from the reopen pick, else from nothing', () => {
    const initial = template();
    const reopen = { list: [initial], initial, values: { button: 'b' }, onSent: vi.fn() };
    expect(fillOf(reopen, {})).toEqual({ first: initial, carried: { button: 'b' }, context: {} });
    expect(fillOf(undefined, {})).toEqual({ first: null, carried: undefined, context: {} });
  });
});

describe('lessonError', () => {
  it('asks for a lesson only after a try without one', () => {
    expect(lessonError(true, '')).toBe(t.inbox.composer.pickLesson);
    expect(lessonError(true, 'l1')).toBeUndefined();
    expect(lessonError(false, '')).toBeUndefined();
  });
});

describe('missingShown', () => {
  const tpl = template({ params: ['student_names'] });

  it('lists the missing values only after a try', () => {
    expect(missingShown({ tpl, tried: true, values: {} }).length).toBeGreaterThan(0);
    expect(missingShown({ tpl, tried: false, values: {} })).toEqual([]);
    expect(missingShown({ tpl: undefined, tried: true, values: {} })).toEqual([]);
  });
});

describe('sendDisabled', () => {
  it('waits for a pick, a settled send and an open lesson', () => {
    expect(sendDisabled({ picked: true, pending: false, noLesson: false })).toBe(false);
    expect(sendDisabled({ picked: false, pending: false, noLesson: false })).toBe(true);
    expect(sendDisabled({ picked: true, pending: true, noLesson: false })).toBe(true);
    expect(sendDisabled({ picked: true, pending: false, noLesson: true })).toBe(true);
  });
});

describe('submitLabel', () => {
  it('says sending while pending', () => {
    expect(submitLabel(true)).toBe(t.inbox.composer.sending);
    expect(submitLabel(false)).toBe(t.inbox.composer.sendTemplate);
  });
});
