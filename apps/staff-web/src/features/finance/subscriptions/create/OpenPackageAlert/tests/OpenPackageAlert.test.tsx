import { ApiError } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button, t } from '@ab/web-kit';
import { OpenPackageAlert } from '@/features/finance/subscriptions/create/OpenPackageAlert';

const ID = '5b000000-0000-4000-8000-000000000001';
const duplicate = new ApiError(409, {
  code: 'duplicate_open_package',
  message: 'duplicate_open_package',
  id: ID,
});

describe('OpenPackageAlert', () => {
  it('a 409 duplicate_open_package says so and opens the open package', () => {
    const onOpen = vi.fn();
    render(
      <OpenPackageAlert
        error={duplicate}
        text="x"
        action={(id) => (
          <Button type="button" onClick={() => onOpen(id)}>
            {t.openPackage.open}
          </Button>
        )}
      />,
    );
    expect(screen.getByRole('alert').textContent).toContain(t.openPackage.duplicate);
    fireEvent.click(screen.getByRole('button', { name: t.openPackage.open }));
    expect(onOpen).toHaveBeenCalledWith(ID);
  });

  it('any other failure shows the form’s own text, no button', () => {
    render(
      <OpenPackageAlert
        error={new ApiError(400, { code: 'renewal_overlaps_current' })}
        text="تعذّر"
        action={() => <Button type="button">x</Button>}
      />,
    );
    expect(screen.getByRole('alert').textContent).toBe('تعذّر');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
