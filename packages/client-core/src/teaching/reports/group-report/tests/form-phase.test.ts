import { describe, expect, it } from 'vitest';
import { formPhase, unsentEdit } from '../form-phase';

const idle = { sent: false, pending: false, failed: false, unsaved: false };

describe('formPhase: what a form tells the row', () => {
  it.each([
    [idle, null],
    [{ ...idle, pending: true }, 'sending'],
    [{ ...idle, failed: true }, 'failed'],
    [{ ...idle, unsaved: true }, 'unsaved'],
    [{ ...idle, unsaved: true, failed: true }, 'failedUnsaved'],
    [{ ...idle, unsaved: true, refused: true }, 'refused'],
    [{ ...idle, refused: true }, null],
    [{ ...idle, unsaved: true, refused: true, pending: true }, 'sending'],
    [{ ...idle, sent: true }, null],
    [{ ...idle, sent: true, unsaved: true, refused: true }, 'editRefused'],
    [{ ...idle, sent: true, refused: true }, null],
    [{ ...idle, sent: true, unsaved: true }, 'edited'],
    [{ ...idle, sent: true, unsaved: true, pending: true }, 'resending'],
    [{ ...idle, sent: true, unsaved: true, failed: true }, 'editFailed'],
  ])('%j → %s', (form, phase) => {
    expect(formPhase(form)).toBe(phase);
  });
});

describe('unsentEdit', () => {
  it('only while the edit is open and its text is another', () => {
    expect(unsentEdit(true, { a: 'x' }, { a: 'y' })).toBe(true);
    expect(unsentEdit(true, { a: 'x' }, { a: 'x' })).toBe(false);
    expect(unsentEdit(false, { a: 'x' }, { a: 'y' })).toBe(false);
  });
});
