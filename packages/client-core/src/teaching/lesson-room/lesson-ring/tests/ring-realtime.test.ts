import { describe, expect, it, vi } from 'vitest';
import type { RingRealtime } from '../lesson-ring.types';
import { subscribeRings } from '../ring-realtime';
import { realtimeFake } from './realtime.test-util';

const LESSON = '00000000-0000-4000-8000-000000000001';

describe('subscribeRings', () => {
  it('listens to updates of this lesson rings on a topic of its own', () => {
    const f = realtimeFake();
    const onChange = vi.fn();
    subscribeRings(f.realtime, { lessonId: LESSON, onChange });
    subscribeRings(f.realtime, { lessonId: LESSON, onChange });
    expect(f.on).toHaveBeenCalledWith(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'lesson_rings', filter: `lesson_id=eq.${LESSON}` },
      onChange,
    );
    const topics = f.open.mock.calls.map((c) => c[0]);
    expect(topics[0]).toMatch(/^lesson_rings:/);
    expect(topics[0]).not.toBe(topics[1]);
    f.fire();
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('removes its channel on unsubscribe', () => {
    const f = realtimeFake();
    subscribeRings(f.realtime, { lessonId: LESSON, onChange: vi.fn() })();
    expect(f.removeChannel).toHaveBeenCalledWith(f.channel);
  });

  it('does nothing when realtime is missing or throws', () => {
    const removeChannel = vi.fn(() => Promise.resolve('ok'));
    const broken: RingRealtime = {
      channel: () => {
        throw new Error('no realtime');
      },
      removeChannel,
    };
    const stop = subscribeRings(broken, { lessonId: LESSON, onChange: vi.fn() });
    expect(stop).not.toThrow();
    expect(removeChannel).not.toHaveBeenCalled();
  });
});
