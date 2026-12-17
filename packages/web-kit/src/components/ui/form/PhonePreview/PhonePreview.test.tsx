import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { PhonePreview } from './PhonePreview';

describe('PhonePreview', () => {
  it('a valid number shows the E.164 form it will be saved as', () => {
    render(<PhonePreview value="00971 50 123 4567" />);
    expect(screen.getByText('+971501234567')).toBeTruthy();
    expect(screen.getByText(t.students.phoneSavedAs, { exact: false })).toBeTruthy();
  });

  it('an invalid or empty number shows nothing', () => {
    const { container, rerender } = render(<PhonePreview value="971501234567" />);
    expect(container.textContent).toBe('');
    rerender(<PhonePreview value="" />);
    expect(container.textContent).toBe('');
  });
});
