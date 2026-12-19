import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { RingButtonView } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RingButton } from '@ab/web-kit/components/lesson-call';

const w = t.lessonCall.button;
const face = (over: Partial<RingButtonView> = {}): RingButtonView => ({
  ...{ show: true, label: 'toStudent', enabled: true, status: null, hint: null },
  ...over,
});
const draw = (view: RingButtonView, more: { busy?: boolean; refusal?: string | null } = {}) => {
  const onRing = vi.fn();
  const { container } = render(
    <RingButton
      view={view}
      name="سلمى"
      refusal={more.refusal ?? null}
      busy={more.busy}
      onRing={onRing}
    />,
  );
  return { onRing, container };
};
const button = (label: string) => screen.getByRole('button', { name: new RegExp(label) });

describe('the ring button faces (docs/79 §2)', () => {
  it.each([
    ['toStudent', w.toStudent],
    ['toTeacher', w.toTeacher],
  ] as const)('%s: an enabled press rings once', (label, text) => {
    const { onRing } = draw(face({ label }));
    expect(button(text).textContent).toBe(text);
    fireEvent.click(button(text));
    expect(onRing).toHaveBeenCalledTimes(1);
  });

  it('names the callee in the accessible name, keeping the visible label first', () => {
    draw(face());
    expect(screen.getByRole('button').getAttribute('aria-label')).toBe(`${w.toStudent}: سلمى`);
  });

  it.each([
    ['ringing', w.ringing],
    ['limit', w.limit],
  ] as const)('%s: disabled with its own words', (label, text) => {
    const { onRing } = draw(face({ label, enabled: false }));
    expect(button(text).hasAttribute('disabled')).toBe(true);
    fireEvent.click(button(text));
    expect(onRing).not.toHaveBeenCalled();
  });

  it('busy (a press on its way) disables the button', () => {
    draw(face(), { busy: true });
    expect(button(w.toStudent).hasAttribute('disabled')).toBe(true);
  });

  it('hidden when the gate says no: nothing is drawn', () => {
    const { container } = draw(face({ show: false }));
    expect(container.textContent).toBe('');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('the last ring under the button', () => {
  it.each([
    ['declined', w.declined.replace('{name}', 'سلمى')],
    ['missed', w.missed],
    ['answered', w.answered],
  ] as const)('%s says so', (status, text) => {
    draw(face({ status }));
    expect(screen.getByRole('status').textContent).toBe(text);
  });

  it.each([
    [{ key: 'left', n: 2 } as const, w.left.replace('{n}', '2')],
    [{ key: 'tomorrow', n: 4 } as const, w.tomorrow.replace('{n}', '4')],
  ])('the help line carries its count: %o', (hint, text) => {
    draw(face({ hint }));
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('no last ring: no status line', () => {
    draw(face());
    expect(screen.queryByRole('status')).toBeNull();
  });

  it("the API's refusal shows as an alert", () => {
    draw(face({ label: 'limit', enabled: false }), { refusal: t.lessonCall.refusal.daily_limit });
    expect(screen.getByRole('alert').textContent).toBe(t.lessonCall.refusal.daily_limit);
  });
});
