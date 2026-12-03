import { describe, expect, test } from 'vitest';
import { EMPTY_BOARD } from '@ab/web-kit/classroom/board/model/model';
import { shareLists } from '@ab/web-kit/classroom/share/share-requests/share-lists';
import type { ShareViewInput } from '@ab/web-kit/classroom/share/share-requests/share-requests.types';
import { aTile as tile } from './tile.builder';

const grant = () => Promise.resolve();

const input = (over: Partial<ShareViewInput> = {}): ShareViewInput => ({
  pending: [],
  tiles: [],
  board: EMPTY_BOARD,
  grant,
  canGrant: true,
  ...over,
});

describe('shareLists', () => {
  test('a guest without the right to grant sees no lists', () => {
    const tiles = [tile('g1', { shareAllowed: true })];
    const pending = [{ identity: 'g1', what: 'draw' as const }];
    expect(shareLists(input({ canGrant: false, tiles, pending }))).toEqual({
      pending: [],
      granted: [],
      drawers: [],
    });
  });

  test('pending keeps unanswered requests of people still in the room', () => {
    const tiles = [tile('g1'), tile('g2', { shareAllowed: true }), tile('me', { isLocal: true })];
    const pending = [
      { identity: 'g1', what: 'screen' as const },
      { identity: 'g2', what: 'screen' as const },
      { identity: 'gone', what: 'draw' as const },
      { identity: 'me', what: 'draw' as const },
      { identity: 'g1', what: 'open' as const },
    ];
    expect(shareLists(input({ tiles, pending })).pending).toEqual([
      { tile: tiles[0], what: 'screen' },
      { tile: tiles[0], what: 'open' },
    ]);
  });

  test('a board open to all, or drawing for every student, answers those requests', () => {
    const tiles = [tile('g1')];
    const pending = [
      { identity: 'g1', what: 'draw' as const },
      { identity: 'g1', what: 'open' as const },
    ];
    const board = { ...EMPTY_BOARD, open: true, studentsCanDraw: true };
    expect(shareLists(input({ tiles, pending, board })).pending).toEqual([]);
    const named = { ...EMPTY_BOARD, allowed: ['g1'] };
    expect(shareLists(input({ tiles, pending, board: named })).pending).toEqual([
      { tile: tiles[0], what: 'open' },
    ]);
  });

  test('with no grant route, screen requests and granted guests are hidden', () => {
    const tiles = [tile('g1', { shareAllowed: true }), tile('g2')];
    const pending = [{ identity: 'g2', what: 'screen' as const }];
    const lists = shareLists(input({ tiles, pending, grant: null }));
    expect(lists.pending).toEqual([]);
    expect(lists.granted).toEqual([]);
  });

  test('granted and drawers list guests only, never staff or screen tiles', () => {
    const tiles = [
      tile('g1', { shareAllowed: true }),
      tile('t1', { role: 'teacher', shareAllowed: true }),
      tile('g1:screen', { kind: 'screen', shareAllowed: true }),
      tile('g2'),
    ];
    const board = { ...EMPTY_BOARD, allowed: ['g2', 't1'] };
    const lists = shareLists(input({ tiles, board }));
    expect(lists.granted).toEqual([tiles[0]]);
    expect(lists.drawers).toEqual([tiles[3]]);
  });
});
