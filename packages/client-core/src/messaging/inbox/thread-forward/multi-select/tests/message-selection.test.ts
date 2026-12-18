import { describe, expect, it } from 'vitest';
import { createMessageSelection } from '../message-selection.store';

const PHONE = '+966552147730';

describe('selecting several messages of one chat', () => {
  it('starts with none; the first pick starts it in that chat', () => {
    const s = createMessageSelection();
    expect(s.getState()).toMatchObject({ phone: null, ids: [] });
    s.getState().begin(PHONE, 'a');
    expect(s.getState()).toMatchObject({ phone: PHONE, ids: ['a'] });
  });

  it('a tap adds or removes, keeping the order of the picks', () => {
    const s = createMessageSelection();
    s.getState().begin(PHONE, 'a');
    s.getState().toggle('c');
    s.getState().toggle('b');
    expect(s.getState().ids).toEqual(['a', 'c', 'b']);
    s.getState().toggle('c');
    expect(s.getState().ids).toEqual(['a', 'b']);
  });

  it('removing the last pick ends the selection', () => {
    const s = createMessageSelection();
    s.getState().begin(PHONE, 'a');
    s.getState().toggle('a');
    expect(s.getState()).toMatchObject({ phone: null, ids: [] });
  });

  it('a tap with no selection started does nothing', () => {
    const s = createMessageSelection();
    s.getState().toggle('a');
    expect(s.getState()).toMatchObject({ phone: null, ids: [] });
  });

  it('clear ends it; beginning in another chat starts over there', () => {
    const s = createMessageSelection();
    s.getState().begin(PHONE, 'a');
    s.getState().toggle('b');
    s.getState().begin('+201000000000', 'z');
    expect(s.getState()).toMatchObject({ phone: '+201000000000', ids: ['z'] });
    s.getState().clear();
    expect(s.getState()).toMatchObject({ phone: null, ids: [] });
  });
});
