// @vitest-environment jsdom
import { reportView, SENT_REPORT } from '@ab/shared/testing';
import { renderHook } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../../core/http';
import { reportEntryValues } from '../../entry-values';
import { StudentFormContext } from '../student-form-port';
import { useEntryPhase } from '../use-entry-phase';

type Form = Parameters<typeof useEntryPhase>[0];

function told(over: Partial<Form>) {
  const report = over.report ?? reportView();
  const tell = vi.fn<(studentId: string, phase: unknown) => void>();
  const port: ComponentProps<typeof StudentFormContext>['value'] = {
    name: 'A',
    sent: vi.fn(),
    tell,
  };
  const form: Form = {
    report,
    studentProgram: 'quran',
    values: reportEntryValues(report, 'quran'),
    submit: { isPending: false, error: null },
    mode: { mode: 'draft', locked: false },
    ...over,
  };
  renderHook(() => useEntryPhase(form), {
    wrapper: ({ children }) => <StudentFormContext value={port}>{children}</StudentFormContext>,
  });
  return tell.mock.lastCall;
}

describe('useEntryPhase: what a form of the first version tells the row', () => {
  const sent = reportView(SENT_REPORT);
  const typed = { ...reportEntryValues(sent, 'quran'), notes: 'typed' };
  const editing = { mode: 'editing', locked: false } as const;

  it('a first send: on its way, refused, or nothing', () => {
    expect(told({})).toEqual(['s-1', null]);
    expect(told({ submit: { isPending: true, error: null } })).toEqual(['s-1', 'sending']);
    expect(told({ submit: { isPending: false, error: new Error('x') } })).toEqual([
      's-1',
      'failed',
    ]);
  });

  it('a correction counts only once the open edit differs from what was sent', () => {
    expect(told({ report: sent, mode: editing })).toEqual(['s-1', null]);
    expect(told({ report: sent, mode: editing, values: typed })).toEqual(['s-1', 'edited']);
    expect(told({ report: sent, values: typed })).toEqual(['s-1', null]);
  });

  const conflict = { isPending: false, error: new ApiError(409, { code: 'version_conflict' }) };
  const lost = { isPending: false, error: new TypeError('x') };
  const draftOf = (over: object) => ({ changed: false, failed: false, ...over });

  it('a first send refused for good: the words stay here alone', () => {
    expect(told({ submit: conflict })).toEqual(['s-1', 'refused']);
  });

  it('a draft save that failed counts only while the text differs', () => {
    expect(told({ draft: draftOf({ changed: true, failed: true }) })).toEqual(['s-1', 'unsaved']);
    expect(told({ draft: draftOf({ failed: true }) })).toEqual(['s-1', null]);
    expect(told({ draft: draftOf({ changed: true }) })).toEqual(['s-1', null]);
  });

  it('the answer was lost but the report received: only newer words count', () => {
    const received = { read: sent, submit: lost };
    const values = reportEntryValues(sent, 'quran');
    expect(told({ ...received, values })).toEqual(['s-1', null]);
    expect(told({ ...received, values: { ...values, notes: 'more' } })).toEqual(['s-1', 'refused']);
  });

  it('spaces the server trims are no newer words', () => {
    const values = reportEntryValues(sent, 'quran');
    const spaced = { ...values, notes: `${values.notes}  ` };
    expect(told({ read: sent, submit: lost, values: spaced })).toEqual(['s-1', null]);
  });

  it('a closed edit whose words still show counts only where the form shows them', () => {
    const closed = { report: sent, mode: { mode: 'closed', locked: true }, values: typed } as const;
    expect(told(closed)).toEqual(['s-1', null]);
    expect(told({ ...closed, showsClosed: true })).toEqual(['s-1', 'editRefused']);
  });
});
