import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { Label, RequiredLegend, RequiredMark } from '@ab/web-kit/components/ui/form/Label/Label';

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

describe('RequiredMark', () => {
  it('draws the « *» hidden from assistive tech', () => {
    const { container } = render(<RequiredMark />);
    const mark = container.querySelector('span');
    expect(mark?.getAttribute('aria-hidden')).toBe('true');
    expect(mark?.textContent).toBe(' *');
  });
});

describe('RequiredLegend', () => {
  it('explains the required mark', () => {
    render(<RequiredLegend />);
    expect(screen.getByText(t.common.requiredLegend).tagName).toBe('P');
  });
});
