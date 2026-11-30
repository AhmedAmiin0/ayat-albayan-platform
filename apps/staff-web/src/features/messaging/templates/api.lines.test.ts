import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import {
  canSubmit,
  checkTemplateHealth,
  lineSyncErrorText,
  moveTemplateLine,
  otherLine,
  templateErrorText,
} from './api';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import { checked } from './lines/template-lines-fixture';
import { phonesOf } from './lines/use-template-lines';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));

describe('template routes per number (owner 2026-10-18)', () => {
  it('health posts the line when given, an empty body for both', async () => {
    mockApi.onWrite(() => ({ lines: [], templates: [] }));
    await checkTemplateHealth('chat');
    expect(mockApi.writes().at(-1)).toEqual({
      method: 'POST',
      path: '/messaging/templates/health',
      body: { line: 'chat' },
    });
    await checkTemplateHealth();
    expect(mockApi.writes().at(-1)).toEqual({
      method: 'POST',
      path: '/messaging/templates/health',
      body: {},
    });
  });

  it('move patches the row’s line', async () => {
    mockApi.onWrite(() => ({ template: template({ key: 'a b' }), sync: null }));
    await moveTemplateLine({ key: 'a b', line: 'notifications' });
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/messaging/templates/a%20b/line',
      body: { line: 'notifications' },
    });
  });

  it('canSubmit no longer cares about the line; otherLine flips', () => {
    expect(canSubmit({ status: 'missing' })).toBe(true);
    expect(canSubmit({ status: 'rejected' })).toBe(true);
    expect(canSubmit({ status: 'not_submitted' })).toBe(true);
    expect(canSubmit({ status: 'pending' })).toBe(false);
    expect(otherLine('chat')).toBe('notifications');
    expect(otherLine('notifications')).toBe('chat');
  });

  it('allow_list_only and line failures read in words', () => {
    expect(templateErrorText(new ApiError(403, { code: 'allow_list_only' }))).toBe(
      t.templates.error.allow_list_only,
    );
    expect(lineSyncErrorText({ line: 'chat', error: 'kapso_auth' })).toBe(
      t.templates.error.kapso_auth,
    );
    expect(lineSyncErrorText({ line: 'chat', error: 'meta_error', message: 'boom' })).toBe(
      t.templates.error.meta_error.replace('{message}', 'boom'),
    );
    expect(lineSyncErrorText({ line: 'chat', error: 'meta_error' })).toBe(
      t.templates.error.meta_error.replace('{message}', '—'),
    );
    expect(lineSyncErrorText({ line: 'chat' })).toBe(t.common.error);
  });

  it('line-bound errors name the line the API sent (and its app id key), never a hard-coded one', () => {
    const e = t.templates.error;
    const { chat, notifications } = t.enums.waLine;
    expect(templateErrorText(new ApiError(409, { code: 'needs_app_id', line: 'chat' }))).toBe(
      e.needs_app_id.replace('{line}', chat).replace('{key}', 'WA_CHAT_APP_ID'),
    );
    expect(
      templateErrorText(new ApiError(409, { code: 'needs_app_id', line: 'notifications' })),
    ).toBe(e.needs_app_id.replace('{line}', notifications).replace('{key}', 'WA_APP_ID'));
    expect(templateErrorText(new ApiError(409, { code: 'needs_meta_driver', line: 'chat' }))).toBe(
      e.needs_meta_driver.replace('{line}', chat),
    );
    expect(templateErrorText(new ApiError(503, { code: 'not_configured', line: 'chat' }))).toBe(
      e.not_configured.replace('{line}', chat),
    );
    expect(lineSyncErrorText({ line: 'chat', error: 'not_configured' })).toBe(
      e.not_configured.replace('{line}', chat),
    );
    expect(templateErrorText(new ApiError(503, { code: 'not_configured' }))).not.toContain(
      '{line}',
    );
  });

  it('phonesOf keeps only the numbers Meta answered', () => {
    expect(phonesOf(undefined)).toEqual({});
    expect(phonesOf([checked('notifications', '+1 555'), checked('chat', null)])).toEqual({
      notifications: '+1 555',
    });
  });
});
