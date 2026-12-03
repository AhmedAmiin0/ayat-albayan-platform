import type { RegistrationMatch } from '@ab/shared';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { confirmLine } from './confirm-line';

const MATCH: RegistrationMatch = {
  name: 'Lina',
  code: 'AB-0007',
  status: 'active',
  teacher_name: null,
};

describe('confirmLine', () => {
  it('fills the name and the code into the confirm text', () => {
    const { container } = render(<p>{confirmLine(MATCH)}</p>);
    const expected = t.inbox.linkFamily.confirm
      .replace('{name}', MATCH.name)
      .replace('{code}', MATCH.code);
    expect(container.textContent).toBe(expected);
  });

  it('keeps the name in a bidi island and the code left to right', () => {
    const { container } = render(<p>{confirmLine(MATCH)}</p>);
    expect(container.querySelector('bdi')?.textContent).toBe(MATCH.name);
    expect(container.querySelector('[dir="ltr"]')?.textContent).toBe(MATCH.code);
  });
});
