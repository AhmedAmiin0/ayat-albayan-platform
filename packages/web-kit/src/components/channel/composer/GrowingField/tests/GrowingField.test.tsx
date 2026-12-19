import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GrowingField } from '@ab/web-kit/components/channel/composer/GrowingField';

const LABEL = 'نص الرسالة';
const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: LABEL });

function contentHeight(px: number): void {
  vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockReturnValue(px);
}

function Controlled({ start = '' }: { start?: string }) {
  return <GrowingField label={LABEL} defaultValue={start} />;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GrowingField', () => {
  it('is a one-row text box named by its label, reading its own direction', () => {
    render(<Controlled />);
    expect(field().getAttribute('rows')).toBe('1');
    expect(field().getAttribute('dir')).toBe('auto');
    expect(field().className).toContain('min-h-11');
  });

  it('never scrolls inside itself and has no height cap', () => {
    render(<Controlled />);
    const classes = field().className.split(' ');
    expect(classes).toContain('overflow-y-hidden');
    expect(classes.some((c) => c.startsWith('max-h'))).toBe(false);
    expect(field().style.overflowY).toBe('');
  });

  it('takes the height of all its text, however tall', () => {
    contentHeight(2400);
    render(<GrowingField label={LABEL} value={'سطر\n'.repeat(100)} onChange={vi.fn()} />);
    expect(field().style.height).toBe('2400px');
  });

  it('refits as the person types in an uncontrolled box', () => {
    render(<Controlled />);
    contentHeight(96);
    fireEvent.input(field(), { target: { value: 'سطر\nسطر\nسطر' } });
    expect(field().style.height).toBe('96px');
  });

  it('passes its props and its ref to the text box', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const onChange = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <GrowingField
        ref={ref}
        label={LABEL}
        placeholder="اكتب ردك"
        value=""
        onChange={onChange}
        onKeyDown={onKeyDown}
        className="flex-1"
      />,
    );
    fireEvent.change(field(), { target: { value: 'أهلًا' } });
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(ref.current).toBe(field());
    expect(field().getAttribute('placeholder')).toBe('اكتب ردك');
    expect(field().className).toContain('flex-1');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it('a callback ref gets the element too', () => {
    const seen = vi.fn();
    render(<GrowingField ref={seen} label={LABEL} />);
    expect(seen).toHaveBeenCalledWith(field());
  });

  it('keeps 5,000 characters on 200 lines whole, caret at the end, no inner scroll', () => {
    contentHeight(4800);
    const long = Array.from({ length: 200 }, (_, i) => `${String(i).padStart(3, '0')} ${'ب'.repeat(20)}`)
      .join('\n')
      .slice(0, 5000);
    render(<Controlled start={long} />);
    const box = field();
    box.focus();
    box.setSelectionRange(long.length, long.length);
    expect(box.value).toBe(long);
    expect(box.value.split('\n')).toHaveLength(200);
    expect(box.selectionStart).toBe(long.length);
    expect(['auto', 'scroll']).not.toContain(box.style.overflowY);
  });
});
