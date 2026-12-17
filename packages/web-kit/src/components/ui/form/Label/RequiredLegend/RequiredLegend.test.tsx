import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RequiredLegend } from '@ab/web-kit/components/ui/form/Label';

describe('RequiredLegend', () => {
  it('explains the required mark', () => {
    render(<RequiredLegend />);
    expect(screen.getByText(t.common.requiredLegend).tagName).toBe('P');
  });
});
