import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events/event-listeners';
import { AutomationStartsListener } from '@/modules/messaging/numbers/crm/automations/listeners/automation-starts.listener';

const ID = 'c7000000-0000-4000-8000-000000000001';
const CONTACT = 'c7000000-0000-4000-8000-000000000002';
const TAG = 'c7000000-0000-4000-8000-000000000003';
const AT = '2027-01-04T09:00:00.000Z';

function setup(on = true, started = 1) {
  const listeners = new EventListeners();
  const gate = { on: vi.fn(async () => on) };
  const repo = {
    startOnTag: vi.fn(async () => started),
    onMessage: vi.fn(async () => started),
    merge: vi.fn(async () => 1),
  };
  const job = { kick: vi.fn(async () => undefined) };
  // The doubles stand in for the Nest providers; only their used methods exist.
  const listener = Reflect.construct(AutomationStartsListener, [
    listeners,
    gate,
    repo,
    job,
  ]) as AutomationStartsListener;
  listener.onModuleInit();
  return { handlers: listeners.handlers(), repo, job };
}

const tagAdded = {
  id: ID,
  occurred_at: AT,
  kind: 'contact.tag_added' as const,
  payload: { contact_id: CONTACT, tag_id: TAG },
};
const received = {
  id: ID,
  occurred_at: AT,
  kind: 'message.received' as const,
  payload: { message_id: ID, conversation_id: CONTACT },
};
const merged = {
  id: ID,
  occurred_at: AT,
  kind: 'contact.merged' as const,
  payload: { contact_id: CONTACT, merged_id: TAG, by_id: null },
};

describe('the automations listeners', () => {
  it('start a tag run keyed by the event, then kick the job', async () => {
    const t = setup();
    await t.handlers['contact.tag_added'](tagAdded);
    expect(t.repo.startOnTag).toHaveBeenCalledWith({
      eventKey: `tag:${ID}`,
      contactId: CONTACT,
      tagId: TAG,
    });
    expect(t.job.kick).toHaveBeenCalledOnce();
  });

  it('hand an inbound message to one SQL call; no start, no kick', async () => {
    const t = setup(true, 0);
    await t.handlers['message.received'](received);
    expect(t.repo.onMessage).toHaveBeenCalledWith(ID);
    expect(t.job.kick).not.toHaveBeenCalled();
  });

  it('move a merged contact’s runs', async () => {
    const t = setup();
    await t.handlers['contact.merged'](merged);
    expect(t.repo.merge).toHaveBeenCalledWith(CONTACT, TAG);
  });

  it('call nothing with the section off', async () => {
    const t = setup(false);
    await t.handlers['contact.tag_added'](tagAdded);
    await t.handlers['message.received'](received);
    await t.handlers['contact.merged'](merged);
    for (const fn of Object.values(t.repo)) expect(fn).not.toHaveBeenCalled();
  });
});
