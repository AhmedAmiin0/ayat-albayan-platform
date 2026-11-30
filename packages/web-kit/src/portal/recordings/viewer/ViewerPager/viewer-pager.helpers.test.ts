import { describe, expect, it, vi } from 'vitest';
import { lessonFile } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { goTo } from './viewer-pager.helpers';

describe('goTo', () => {
  it('opens the neighbour it was made for', () => {
    const onGo = vi.fn();
    const file = lessonFile({ id: 'p1' });
    goTo({ onGo, file })();
    expect(onGo).toHaveBeenCalledWith(file);
  });

  it('does nothing past either end', () => {
    const onGo = vi.fn();
    goTo({ onGo, file: null })();
    expect(onGo).not.toHaveBeenCalled();
  });
});
