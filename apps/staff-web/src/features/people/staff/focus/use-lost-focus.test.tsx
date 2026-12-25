import { fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Dialog } from '@ab/web-kit';
import { useLostFocus } from '.';

type Leaves = 'never' | 'with the dialog' | 'later';

/** A list whose row may leave with the change its dialog made, or once the list is read again. */
function Host({ row: leaves }: { row: Leaves }) {
  const [open, setOpen] = useState(false);
  const [row, setRow] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);
  useLostFocus(title, open);
  const close = () => {
    setRow(leaves !== 'with the dialog');
    setOpen(false);
  };
  return (
    <>
      <button type="button" onClick={() => setRow(leaves === 'never')}>
        read again
      </button>
      <h2 ref={title} tabIndex={-1}>
        papers
      </h2>
      {row && (
        <button type="button" onClick={() => setOpen(true)}>
          row
        </button>
      )}
      {open && (
        <Dialog title="sure?" onClose={close}>
          <button type="button" onClick={close}>
            yes
          </button>
        </Dialog>
      )}
    </>
  );
}

const openAndClose = () => {
  const opener = screen.getByRole('button', { name: 'row' });
  opener.focus();
  fireEvent.click(opener);
  fireEvent.click(screen.getByRole('button', { name: 'yes' }));
};

describe('the focus once a dialog closes', () => {
  it('nothing is focused on the way in', () => {
    render(<Host row="never" />);
    expect(document.activeElement).toBe(document.body);
  });

  it('goes back to what opened the dialog while that is still there', () => {
    render(<Host row="never" />);
    openAndClose();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'row' }));
  });

  it('goes to the heading when the opener left with the change', () => {
    render(<Host row="with the dialog" />);
    openAndClose();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'papers' }));
  });

  it('goes to the heading when the opener leaves a moment later', () => {
    render(<Host row="later" />);
    openAndClose();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'row' }));
    fireEvent.click(screen.getByRole('button', { name: 'read again' }));
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'papers' }));
  });

  it('is not taken from whatever got it since', () => {
    render(<Host row="later" />);
    openAndClose();
    const reread = screen.getByRole('button', { name: 'read again' });
    reread.focus();
    fireEvent.click(reread);
    expect(document.activeElement).toBe(reread);
  });
});
