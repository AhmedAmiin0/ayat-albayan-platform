import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WizardSteps } from '@ab/web-kit/components/ui/layout/WizardSteps/WizardSteps';

const labels = ['الجمهور', 'الرسالة', 'المراجعة'];

describe('WizardSteps', () => {
  it('says where the person is and marks the current step for a screen reader', () => {
    render(<WizardSteps labels={labels} current={1} stepOf="الخطوة {n} من {total}" />);
    expect(screen.getByText('الخطوة 2 من 3')).toBeTruthy();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[1]?.getAttribute('aria-current')).toBe('step');
    expect(items[0]?.getAttribute('aria-current')).toBeNull();
  });

  it('keeps every step name for a screen reader, the others hidden only on a phone', () => {
    render(<WizardSteps labels={labels} current={0} stepOf="{n}/{total}" />);
    for (const label of labels) expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByText('الرسالة').className).toContain('max-sm:sr-only');
    expect(screen.getByText('الجمهور').className).not.toContain('sr-only');
  });
});
