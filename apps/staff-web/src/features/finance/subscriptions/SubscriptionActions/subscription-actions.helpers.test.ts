import { describe, expect, it, vi } from 'vitest';
import { pauseToggle } from './subscription-actions.helpers';

const handlers = () => ({
  onPay: vi.fn(),
  onPause: vi.fn(),
  onResume: vi.fn(),
  canPause: true,
  onCancel: vi.fn(),
  onOpen: vi.fn(),
});

describe('pauseToggle', () => {
  it('resumes a paused course', () => {
    const h = handlers();
    expect(pauseToggle(h, true)).toBe(h.onResume);
  });

  it('pauses a running course', () => {
    const h = handlers();
    expect(pauseToggle(h, false)).toBe(h.onPause);
  });
});
