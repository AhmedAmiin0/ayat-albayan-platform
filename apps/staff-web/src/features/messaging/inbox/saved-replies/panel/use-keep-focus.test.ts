import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useKeepFocus } from './use-keep-focus';

function press(target: HTMLElement): boolean {
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

function mount(active: boolean) {
  const home = document.createElement('section');
  const child = document.createElement('span');
  home.append(child);
  document.body.append(home);
  const view = renderHook((on: boolean) => useKeepFocus({ current: home }, on), {
    initialProps: active,
  });
  return { home, child, view };
}

describe('useKeepFocus', () => {
  it('stops a press inside the panel from taking focus while active', () => {
    const { home, child } = mount(true);
    expect(press(child)).toBe(true);
    expect(press(home)).toBe(true);
  });

  it('leaves presses alone while inactive', () => {
    const { child } = mount(false);
    expect(press(child)).toBe(false);
  });

  it('follows the active flag and lets go on unmount', () => {
    const { child, view } = mount(false);
    view.rerender(true);
    expect(press(child)).toBe(true);
    view.unmount();
    expect(press(child)).toBe(false);
  });

  it('leaves presses outside the panel alone', () => {
    mount(true);
    expect(press(document.body)).toBe(false);
  });
});
