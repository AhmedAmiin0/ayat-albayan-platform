import { describe, expect, it } from 'vitest';
import { forwardListState } from './forward-list-state';

describe('forwardListState', () => {
  it('loading wins over everything while the first read runs', () => {
    expect(forwardListState({ isPending: true, isError: true, count: 0 })).toBe('loading');
  });

  it('a failed read is an error, whatever the count', () => {
    expect(forwardListState({ isPending: false, isError: true, count: 3 })).toBe('error');
  });

  it('no chats is empty', () => {
    expect(forwardListState({ isPending: false, isError: false, count: 0 })).toBe('empty');
  });

  it('chats to pick from is the list', () => {
    expect(forwardListState({ isPending: false, isError: false, count: 2 })).toBe('list');
  });
});
