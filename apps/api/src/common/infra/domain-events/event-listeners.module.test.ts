import { Injectable, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { EventListeners } from './event-listeners';
import { EventListenersModule } from './event-listeners.module';

@Injectable()
class Feature {
  constructor(readonly listeners: EventListeners) {}
}
@Module({ providers: [Feature] })
class FeatureModule {}

describe('EventListenersModule', () => {
  it('hands every feature module the one registry, without importing it', async () => {
    const app = await Test.createTestingModule({
      imports: [EventListenersModule, FeatureModule],
    }).compile();
    expect(app.get(Feature).listeners).toBe(app.get(EventListeners));
  });
});
