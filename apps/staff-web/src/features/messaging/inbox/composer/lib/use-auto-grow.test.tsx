import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useAutoGrow } from './use-auto-grow';

const proto = HTMLTextAreaElement.prototype;
const original = Object.getOwnPropertyDescriptor(proto, 'scrollHeight');

function Box({ text }: { text: string }) {
  const area = useAutoGrow(text, 128);
  return <textarea ref={area} defaultValue={text} />;
}

function heightOf(text: string, scrollHeight: number): string {
  Object.defineProperty(proto, 'scrollHeight', { configurable: true, get: () => scrollHeight });
  const { container } = render(<Box text={text} />);
  return container.querySelector('textarea')?.style.height ?? '';
}

afterEach(() => {
  if (original) Object.defineProperty(proto, 'scrollHeight', original);
});

describe('useAutoGrow', () => {
  it('fits the box to its text', () => {
    expect(heightOf('two\nlines', 60)).toBe('60px');
  });

  it('stops at the tallest height', () => {
    expect(heightOf('long', 400)).toBe('128px');
  });
});
