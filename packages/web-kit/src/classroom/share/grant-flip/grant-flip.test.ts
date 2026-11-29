import { describe, expect, it, vi } from 'vitest';
import { REQUEST_TEXT } from '@ab/web-kit/classroom/share/request-text';
import { EMPTY_SHARE } from '@ab/web-kit/classroom/share/share-messages';
import { applyFlip } from './grant-flip';
import type { FlipEffects } from './grant-flip.types';

function effects(asked: FlipEffects['asked'] = EMPTY_SHARE.mine) {
  return { asked, dispatch: vi.fn(), setNotice: vi.fn() };
}

describe('applyFlip', () => {
  it('a screen grant always shows its notice and ends the request', () => {
    const fx = effects();
    applyFlip({ what: 'screen', now: true, was: false }, fx);
    expect(fx.setNotice).toHaveBeenCalledWith(REQUEST_TEXT.screen.allowed);
    expect(fx.dispatch).toHaveBeenCalledWith({ kind: 'granted', what: 'screen' });
  });

  it('a draw grant shows its notice only when I asked for it', () => {
    const quiet = effects();
    applyFlip({ what: 'draw', now: true, was: false }, quiet);
    expect(quiet.setNotice).not.toHaveBeenCalled();
    expect(quiet.dispatch).toHaveBeenCalledWith({ kind: 'granted', what: 'draw' });
    const asked = effects({ ...EMPTY_SHARE.mine, draw: 'pending' });
    applyFlip({ what: 'draw', now: true, was: false }, asked);
    expect(asked.setNotice).toHaveBeenCalledWith(REQUEST_TEXT.draw.allowed);
  });

  it('losing screen or draw clears the notice; the board closing does not', () => {
    const fx = effects();
    applyFlip({ what: 'draw', now: false, was: true }, fx);
    expect(fx.setNotice).toHaveBeenCalledWith(null);
    const open = effects();
    applyFlip({ what: 'open', now: false, was: true }, open);
    expect(open.setNotice).not.toHaveBeenCalled();
    expect(open.dispatch).not.toHaveBeenCalled();
  });

  it('an unchanged flag does nothing', () => {
    const fx = effects();
    applyFlip({ what: 'screen', now: true, was: true }, fx);
    expect(fx.setNotice).not.toHaveBeenCalled();
    expect(fx.dispatch).not.toHaveBeenCalled();
  });
});
