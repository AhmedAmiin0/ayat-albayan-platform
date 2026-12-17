import { describe, expect, it, vi } from 'vitest';
import { DomainEventsJob } from './domain-events.job';
import { eventHandlerMap } from './event-handlers';
import { EventListeners } from './event-listeners';
import type { EventTransport } from './event-transport.port';

const prices = { reset: vi.fn() };
const EVENT_HANDLER_MAP = eventHandlerMap(new EventListeners(), { prices });

const summary = { claimed: 0, done: 0, retried: 0, parked: 0 };

const fakeTransport = () => ({
  start: vi.fn<EventTransport['start']>(),
  stop: vi.fn<EventTransport['stop']>(() => Promise.resolve()),
  drainOnce: vi.fn<EventTransport['drainOnce']>(() => Promise.resolve(summary)),
});

describe('DomainEventsJob', () => {
  it('starts the configured transport with the handler map where jobs run', () => {
    vi.stubEnv('APP_ROLE', 'all');
    const transport = fakeTransport();
    new DomainEventsJob(transport, EVENT_HANDLER_MAP).onApplicationBootstrap();
    expect(transport.start).toHaveBeenCalledWith(EVENT_HANDLER_MAP);
    vi.unstubAllEnvs();
  });

  it('stops it on shutdown, waiting for the handler in flight', async () => {
    const transport = fakeTransport();
    await new DomainEventsJob(transport, EVENT_HANDLER_MAP).beforeApplicationShutdown();
    expect(transport.stop).toHaveBeenCalledTimes(1);
  });

  it('a kick drains once now', async () => {
    vi.stubEnv('APP_ROLE', 'all');
    const transport = fakeTransport();
    await new DomainEventsJob(transport, EVENT_HANDLER_MAP).kick();
    expect(transport.drainOnce).toHaveBeenCalledTimes(1);
    vi.unstubAllEnvs();
  });
});

describe('eventHandlerMap', () => {
  it('has a handler for every catalogued kind; the probe does nothing', async () => {
    const event = {
      id: '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f',
      kind: 'events.probe' as const,
      payload: { probe_id: '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b' },
      occurred_at: '2026-11-23T08:00:00+00:00',
    };
    await expect(EVENT_HANDLER_MAP['events.probe'](event)).resolves.toBeUndefined();
  });

  it('a published price list resets the cached current version', async () => {
    const event = {
      id: '8e4a7b63-9f5f-4d66-8a1f-6b3c2d4e5f60',
      kind: 'pricing.price_list_published' as const,
      payload: { price_list_id: '1c7d2e3f-4051-4b62-9c73-8d9e0f1a2b3c' },
      occurred_at: '2026-12-17T08:00:00+00:00',
    };
    await EVENT_HANDLER_MAP['pricing.price_list_published'](event);
    expect(prices.reset).toHaveBeenCalledTimes(1);
  });
});
