import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EMPTY_BOARD } from '@ab/client-core/board';
import type { JoinRole } from '@ab/schedule';
import { fakeBoard } from '@ab/web-kit/classroom/board/board-controller-fixture';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { tile } from '@ab/web-kit/testing';
import { DrawSwitch } from './DrawSwitch';

const B = t.classroom.board;
const name = (who: string) => B.drawRowOf.replace('{name}', who);

function row(o: {
  role?: JoinRole;
  canManage?: boolean;
  studentsCanDraw?: boolean;
  allowed?: string[];
}) {
  const state = {
    ...EMPTY_BOARD,
    studentsCanDraw: o.studentsCanDraw ?? false,
    allowed: o.allowed ?? [],
  };
  const board = fakeBoard({ canManage: o.canManage ?? true, state });
  const who = tile({ key: 'ali', identity: 'ali', name: 'Ali', role: o.role ?? 'guardian' });
  render(<DrawSwitch tile={who} board={board} />);
  return board;
}

describe('DrawSwitch («الكتابة على السبورة» in «الحاضرون»)', () => {
  it('the staff let a guardian write, by identity, with the existing allow message', () => {
    const board = row({});
    const sw = screen.getByRole('switch', { name: name('Ali') });
    expect((sw as HTMLInputElement).checked).toBe(false);
    fireEvent.click(sw);
    expect(board.allowDrawer).toHaveBeenCalledWith('ali', true);
  });

  it('shows an allowed guest on and takes it back', () => {
    const board = row({ role: 'guest', allowed: ['ali'] });
    fireEvent.click(screen.getByRole('switch', { name: name('Ali') }));
    expect(board.allowDrawer).toHaveBeenCalledWith('ali', false);
  });

  it('«كل الطلاب» on: shown on, locked, and says so in words', () => {
    row({ studentsCanDraw: true });
    const sw = screen.getByRole('switch', { name: name('Ali') });
    expect((sw as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText(B.drawAll)).toBeTruthy();
  });

  it('nobody but the staff sees it, and never on a staff or sales row', () => {
    row({ canManage: false });
    expect(screen.queryByRole('switch')).toBeNull();
    row({ role: 'sales' });
    row({ role: 'assistant' });
    expect(screen.queryByRole('switch')).toBeNull();
  });
});
