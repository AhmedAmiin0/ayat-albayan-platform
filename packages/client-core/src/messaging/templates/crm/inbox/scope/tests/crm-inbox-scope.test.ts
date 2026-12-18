import { describe, expect, it } from 'vitest';
import { createCrmInboxScope } from '../crm-inbox-scope.store';

const CHAT = { thread: '+966500000001', id: 'c1', serverNow: '2026-12-18T07:00:00.000Z' };

describe('createCrmInboxScope: the gated inbox state the list and the chat share', () => {
  it('starts with no preview and no chat opened from the gated list', () => {
    const scope = createCrmInboxScope();
    expect(scope.getState().preview).toBeUndefined();
    expect(scope.getState().opened).toEqual({});
  });

  it('a chat opened from the list is found again by its thread key', () => {
    const scope = createCrmInboxScope();
    scope.getState().open(CHAT);
    expect(scope.getState().opened[CHAT.thread]).toEqual({ id: 'c1', serverNow: CHAT.serverNow });
  });

  it('a preview is set and left; clear forgets everything (sign-out)', () => {
    const scope = createCrmInboxScope();
    scope.getState().setPreview('teacher');
    scope.getState().open(CHAT);
    expect(scope.getState().preview).toBe('teacher');
    scope.getState().setPreview(undefined);
    expect(scope.getState().preview).toBeUndefined();
    scope.getState().setPreview('sales');
    scope.getState().clear();
    expect(scope.getState()).toMatchObject({ preview: undefined, opened: {} });
  });
});
