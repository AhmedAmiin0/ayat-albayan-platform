import { fireEvent, render } from '@testing-library/react';
import { useRef, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { useFocusTrap } from './use-focus-trap';

function Trap({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, () => undefined);
  return (
    <div ref={ref} tabIndex={-1} data-testid="trap">
      {children}
    </div>
  );
}

const tab = (shiftKey = false) => fireEvent.keyDown(document.body, { key: 'Tab', shiftKey });

describe('useFocusTrap cycle', () => {
  it('holds Tab when the trap has no control', () => {
    render(<Trap />);
    expect(tab()).toBe(false);
  });

  it('moves focus lost on <body> back in, Tab to the first and Shift+Tab to the last', () => {
    const { getAllByRole } = render(
      <Trap>
        <input aria-label="a" />
        <input aria-label="b" />
      </Trap>,
    );
    const [first, last] = getAllByRole('textbox');
    (document.activeElement as HTMLElement | null)?.blur();
    expect(tab()).toBe(false);
    expect(document.activeElement).toBe(first);
    (document.activeElement as HTMLElement | null)?.blur();
    tab(true);
    expect(document.activeElement).toBe(last);
  });

  it('lets Tab move on between inner controls', () => {
    const { getAllByRole } = render(
      <Trap>
        <input aria-label="a" />
        <input aria-label="b" />
      </Trap>,
    );
    const [first] = getAllByRole('textbox');
    first?.focus();
    expect(fireEvent.keyDown(first as Element, { key: 'Tab' })).toBe(true);
  });
});
