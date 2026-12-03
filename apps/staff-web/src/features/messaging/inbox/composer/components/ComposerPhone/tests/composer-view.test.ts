import { describe, expect, it } from 'vitest';
import {
  hasToolRow,
  shownBox,
  showsTemplate,
  toolFlags,
  type ComposerViewInput,
} from '@/features/messaging/inbox/composer/components/ComposerPhone/composer-view';

const all = { send: true, templates: true, files: true, replies: true, quote: true };
const none = { send: true, templates: true, files: false, replies: false, quote: false };

function view(patch: Partial<ComposerViewInput> = {}): ComposerViewInput {
  return {
    typing: true,
    sendsNone: false,
    templateMode: false,
    access: all,
    hasFile: false,
    ...patch,
  };
}

describe('showsTemplate', () => {
  it('takes a template when the window is closed', () => {
    expect(showsTemplate(view({ typing: false }))).toBe(true);
  });

  it('takes one in template mode only when a template may be sent', () => {
    expect(showsTemplate(view({ templateMode: true }))).toBe(true);
    expect(showsTemplate(view({ templateMode: true, sendsNone: true }))).toBe(false);
    expect(showsTemplate(view())).toBe(false);
  });
});

describe('toolFlags', () => {
  it('offers the toggle and the paperclip while typing', () => {
    expect(toolFlags(view())).toEqual({ toggle: true, attach: true, locked: false, quote: true });
  });

  it('locks saved replies when no text can go', () => {
    expect(toolFlags(view({ typing: false }))).toEqual({
      toggle: false,
      attach: false,
      locked: true,
      quote: true,
    });
  });

  it('hides the toggle when no template may be sent, and what access lacks', () => {
    const flags = toolFlags(view({ sendsNone: true, access: none }));
    expect(flags).toEqual({ toggle: false, attach: false, locked: false, quote: false });
  });
});

describe('hasToolRow', () => {
  const off = { toggle: false, attach: true, locked: false, quote: false };

  it('shows above a template only with a tool other than the paperclip', () => {
    expect(hasToolRow(true, off)).toBe(false);
    expect(hasToolRow(true, { ...off, quote: true })).toBe(true);
    expect(hasToolRow(false, { ...off, toggle: true })).toBe(false);
  });
});

describe('shownBox', () => {
  it('shows nothing on a closed chat with no template to send', () => {
    expect(shownBox(view({ typing: false, sendsNone: true }))).toBe('none');
  });

  it('prefers the template, then a picked file, then saved replies, then text', () => {
    expect(shownBox(view({ typing: false }))).toBe('template');
    expect(shownBox(view({ hasFile: true }))).toBe('file');
    expect(shownBox(view())).toBe('replies');
    expect(shownBox(view({ access: none }))).toBe('text');
  });
});
