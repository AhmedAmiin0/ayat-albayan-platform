import { describe, expect, test, vi } from 'vitest';
import { shareActions } from '@ab/web-kit/classroom/share/share-requests/share-actions';
import type { ShareActionContext } from '@ab/web-kit/classroom/share/share-requests/share-requests.types';
import { aTile } from './tile.builder';

const tile = aTile('g1');

function context(over: Partial<ShareActionContext> = {}) {
  const board = { allowDrawer: vi.fn(), openForAll: vi.fn() };
  const c = {
    pending: [],
    board,
    grant: vi.fn(() => Promise.resolve()),
    dispatch: vi.fn(),
    setNotice: vi.fn(),
    send: vi.fn(),
    ...over,
  };
  return { c, board };
}

describe('shareActions', () => {
  test('request clears the notice, marks mine as asked and sends the request', () => {
    const { c } = context();
    shareActions(c).request('draw');
    expect(c.setNotice).toHaveBeenCalledWith(null);
    expect(c.dispatch).toHaveBeenCalledWith({ kind: 'asked', what: 'draw' });
    expect(c.send).toHaveBeenCalledWith({ t: 'request', what: 'draw' });
  });

  test('allowing a screen settles it and grants the share', () => {
    const { c } = context();
    shareActions(c).allow({ tile, what: 'screen' });
    expect(c.dispatch).toHaveBeenCalledWith({ kind: 'settled', identity: 'g1', what: 'screen' });
    expect(c.grant).toHaveBeenCalledWith({ identity: 'g1', allow: true });
  });

  test('allowing drawing settles it and names the drawer on the board', () => {
    const { c, board } = context();
    shareActions(c).allow({ tile, what: 'draw' });
    expect(c.dispatch).toHaveBeenCalledWith({ kind: 'settled', identity: 'g1', what: 'draw' });
    expect(board.allowDrawer).toHaveBeenCalledWith('g1', true);
  });

  test('opening the board settles every open request at once', () => {
    const pending = [
      { identity: 'g1', what: 'open' as const },
      { identity: 'g2', what: 'draw' as const },
      { identity: 'g3', what: 'open' as const },
    ];
    const dispatch = vi.fn();
    const { c, board } = context({ pending, dispatch });
    shareActions(c).allow({ tile, what: 'open' });
    expect(dispatch.mock.calls).toEqual([
      [{ kind: 'settled', identity: 'g1', what: 'open' }],
      [{ kind: 'settled', identity: 'g3', what: 'open' }],
    ]);
    expect(board.openForAll).toHaveBeenCalledOnce();
  });

  test('deny settles and tells the guest', () => {
    const { c } = context();
    shareActions(c).deny({ tile, what: 'draw' });
    expect(c.dispatch).toHaveBeenCalledWith({ kind: 'settled', identity: 'g1', what: 'draw' });
    expect(c.send).toHaveBeenCalledWith({ t: 'deny', who: 'g1', what: 'draw' });
  });

  test('revoke takes the share back; a failed grant becomes the notice', async () => {
    const grant = vi.fn(() => Promise.reject(new Error('boom')));
    const { c } = context({ grant });
    shareActions(c).revoke(tile);
    expect(grant).toHaveBeenCalledWith({ identity: 'g1', allow: false });
    await vi.waitFor(() => expect(c.setNotice).toHaveBeenCalledWith(expect.any(String)));
  });

  test('with no grant route a screen answer only settles', () => {
    const { c } = context({ grant: null });
    shareActions(c).allow({ tile, what: 'screen' });
    expect(c.dispatch).toHaveBeenCalledWith({ kind: 'settled', identity: 'g1', what: 'screen' });
  });

  test('revokeDraw and dismiss', () => {
    const { c, board } = context();
    shareActions(c).revokeDraw(tile);
    expect(board.allowDrawer).toHaveBeenCalledWith('g1', false);
    shareActions(c).dismiss();
    expect(c.setNotice).toHaveBeenCalledWith(null);
    expect(c.dispatch).toHaveBeenCalledWith({ kind: 'dismissed' });
  });
});
