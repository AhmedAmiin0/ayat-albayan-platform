import type { SavedReply } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { dismissMark, openState, shownReplies, slashOf } from './picker-state';

const reply = (id: string, scope: SavedReply['scope'], title: string): SavedReply => ({
  id,
  scope,
  title,
  body: '',
  attachment: null,
  position: 0,
  updated_at: '',
});
const all = [reply('1', 'shared', 'ترحيب'), reply('2', 'mine', 'متابعة')];
const closed = { slash: null, text: '', enabled: true, manual: false, dismissedAt: null };

describe('slashOf', () => {
  it('reads the «/» search only inside the window', () => {
    expect(slashOf('/تر', true)).toBe('تر');
    expect(slashOf('/تر', false)).toBeNull();
    expect(slashOf('مرحبا', true)).toBeNull();
  });
});

describe('openState', () => {
  it('stays shut with no «/» and no button press', () => {
    expect(openState(closed)).toEqual({ open: false, bySlash: false });
  });
  it('opens by «/» unless that very «/» was dismissed', () => {
    expect(openState({ ...closed, slash: '', text: '/' })).toEqual({ open: true, bySlash: true });
    expect(openState({ ...closed, slash: '', text: '/', dismissedAt: 0 }).open).toBe(false);
  });
  it('opens by the button, which is never by slash', () => {
    expect(openState({ ...closed, manual: true, slash: '', text: '/' })).toEqual({
      open: true,
      bySlash: false,
    });
  });
  it('never opens outside the window', () => {
    expect(openState({ ...closed, manual: true, enabled: false }).open).toBe(false);
  });
});

describe('shownReplies', () => {
  it('matches both tabs after «/» and searches by its text', () => {
    const shown = shownReplies(all, { bySlash: true, slash: 'مت', tab: 'shared', search: 'x' });
    expect(shown.list.map((r) => r.id)).toEqual(['2']);
    expect(shown.query).toBe('مت');
  });
  it('keeps one tab and the panel search when opened by the button', () => {
    const shown = shownReplies(all, { bySlash: false, slash: null, tab: 'shared', search: '' });
    expect(shown.list.map((r) => r.id)).toEqual(['1']);
    expect(shown.query).toBe('');
  });
});

describe('dismissMark', () => {
  it('marks where the live «/» starts, or nothing', () => {
    expect(dismissMark('', 'سلام\n/')).toBe(5);
    expect(dismissMark(null, 'سلام')).toBeNull();
  });
});
