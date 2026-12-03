import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Label } from '@ab/web-kit/components/ui/form/Label';

describe('Label', () => {
  it('renders a label tied to its control, merging the caller class', () => {
    const ref = createRef<HTMLLabelElement>();
    render(
      <Label ref={ref} htmlFor="name" className="extra">
        الاسم
      </Label>,
    );
    const label = screen.getByText('الاسم');
    expect(label.tagName).toBe('LABEL');
    expect(label.getAttribute('for')).toBe('name');
    expect(label.className).toContain('extra');
    expect(ref.current).toBe(label);
  });
});
