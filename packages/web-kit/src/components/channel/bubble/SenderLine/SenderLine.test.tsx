import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { SenderLine } from './SenderLine';

const roles = t.studentChannel.roles;

describe('SenderLine', () => {
  it('a name in its role colour, then the role word', () => {
    const { container } = render(<SenderLine name="أ. فاطمة" role="teacher" />);
    expect(screen.getByText('أ. فاطمة').className).toContain('text-lapis');
    expect(container.textContent).toBe(`أ. فاطمة · ${roles.teacher}`);
  });

  it('the assistant name takes the act colour', () => {
    render(<SenderLine name="سارة" role="sales" />);
    expect(screen.getByText('سارة').className).toContain('text-act');
  });

  it('no name: the role word alone', () => {
    const { container } = render(<SenderLine name="" role="guardian" />);
    expect(container.textContent).toBe(roles.guardian);
  });
});
