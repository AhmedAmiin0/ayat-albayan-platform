import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from './event-listeners';

const event = {
  id: '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f',
  occurred_at: '2026-12-18T08:00:00.000Z',
  kind: 'lesson_room.started' as const,
  payload: { lesson_id: '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b' },
};

describe('EventListeners', () => {
  it('runs every listener of the kind, in registration order', async () => {
    const listeners = new EventListeners();
    const calls: string[] = [];
    const handlers = listeners.handlers();
    listeners.register({ 'lesson_room.started': () => Promise.resolve(void calls.push('a')) });
    listeners.register({ 'lesson_room.ended': () => Promise.resolve(void calls.push('x')) });
    listeners.register({ 'lesson_room.started': () => Promise.resolve(void calls.push('b')) });
    await handlers['lesson_room.started'](event);
    expect(calls).toEqual(['a', 'b']);
  });

  it('is a no-op for a kind nobody listens to', async () => {
    await expect(new EventListeners().handlers()['lesson_room.started'](event)).resolves.toBe(
      undefined,
    );
  });

  it('fails the delivery when a listener throws, so the outbox retries it', async () => {
    const listeners = new EventListeners();
    const after = vi.fn(() => Promise.resolve());
    listeners.register({ 'lesson_room.started': () => Promise.reject(new Error('down')) });
    listeners.register({ 'lesson_room.started': after });
    await expect(listeners.handlers()['lesson_room.started'](event)).rejects.toThrow('down');
    expect(after).not.toHaveBeenCalled();
  });

  it('fans a crm inbox event out to the module that listens to it', async () => {
    const listeners = new EventListeners();
    const heard = vi.fn(() => Promise.resolve());
    listeners.register({ 'conversation.note_added': heard });
    const added = {
      ...event,
      kind: 'conversation.note_added' as const,
      payload: { conversation_id: event.payload.lesson_id, note_id: event.id },
    };
    await listeners.handlers()['conversation.note_added'](added);
    expect(heard).toHaveBeenCalledWith(added);
  });

  it('fans the automations events out (docs/77-crm-automations-plan)', async () => {
    const listeners = new EventListeners();
    const heard = vi.fn(() => Promise.resolve());
    listeners.register({ 'message.received': heard, 'automation.updated': heard });
    const handlers = listeners.handlers();
    const id = event.id;
    const at = event.occurred_at;
    await handlers['message.received']({
      id,
      occurred_at: at,
      kind: 'message.received',
      payload: { message_id: id, conversation_id: id },
    });
    await handlers['automation.updated']({
      id,
      occurred_at: at,
      kind: 'automation.updated',
      payload: { automation_id: id },
    });
    expect(heard).toHaveBeenCalledTimes(2);
  });
});
