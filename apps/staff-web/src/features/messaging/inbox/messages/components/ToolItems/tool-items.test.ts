import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { message } from '@/features/messaging/inbox/testing/inbox-fixture';
import { toolItems } from './tool-items';

const tools = { copy: vi.fn(), download: vi.fn() };
const all = { copy: true, forward: true, download: true };

describe('toolItems', () => {
  it('lists copy, forward and download in menu order', () => {
    const items = toolItems({ message: message(), offers: all, tools, onForward: vi.fn() });
    expect(items.map((item) => item.key)).toEqual(['copy', 'forward', 'download']);
  });

  it('marks each tool shown only when the bubble offers it', () => {
    const offers = { copy: false, forward: true, download: false };
    const items = toolItems({ message: message(), offers, tools, onForward: vi.fn() });
    expect(items.map((item) => item.shown)).toEqual([false, true, false]);
  });

  it('names the download after the file, else after its kind', () => {
    const named = message({ media_mime: 'application/pdf', media_name: 'plan.pdf' });
    const unnamed = message({ media_mime: 'application/pdf', media_name: null });
    const label = (m: typeof named) =>
      toolItems({ message: m, offers: all, tools, onForward: vi.fn() })[2]?.label;
    expect(label(named)).toBe(t.inbox.download.label.replace('{name}', 'plan.pdf'));
    expect(label(unnamed)).not.toContain('plan.pdf');
  });

  it('runs the tool for this message', () => {
    const m = message({ id: 'm9' });
    const onForward = vi.fn();
    const items = toolItems({ message: m, offers: all, tools, onForward });
    items.forEach((item) => item.run());
    expect(tools.copy).toHaveBeenCalledWith(m);
    expect(onForward).toHaveBeenCalledWith(m);
    expect(tools.download).toHaveBeenCalledWith(m);
  });
});
