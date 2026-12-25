import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { signedIn } from '@/test/signed-in';
import { CsvButton } from './CsvButton';

const onClick = vi.fn();
const show = (client = signedIn('exports.read'), disabled = false) =>
  render(
    <QueryClientProvider client={client}>
      <CsvButton label="CSV" disabled={disabled} onClick={onClick} />
    </QueryClientProvider>,
  );

describe('CsvButton: only for who may export (GET /exports asks exports.read)', () => {
  it('with the right it is a button that calls back', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'CSV' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('while a file is on its way it cannot be pressed', () => {
    show(signedIn('exports.read'), true);
    expect(screen.getByRole('button', { name: 'CSV' })).toHaveProperty('disabled', true);
  });

  it('without the right it is not there', () => {
    show(signedIn('payments.read'));
    expect(screen.queryByRole('button')).toBeNull();
  });
});
