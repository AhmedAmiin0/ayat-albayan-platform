// @vitest-environment jsdom
import { reportView, SENT_REPORT } from '@ab/shared/testing';
import { renderHook } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { reportEntryValues } from '../../entry-values';
import { StudentFormContext } from '../student-form-port';
import { useEntryPhase } from '../use-entry-phase';

type Form = Parameters<typeof useEntryPhase>[0];

function told(over: Partial<Form>) {
  const report = over.report ?? reportView();
  const tell = vi.fn();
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
    expect(told({ submit: { isPending: false, error: new Error('x') } })).toEqual(['s-1', 'failed']);
  });

  it('a correction counts only once the open edit differs from what was sent', () => {
    expect(told({ report: sent, mode: editing })).toEqual(['s-1', null]);
    expect(told({ report: sent, mode: editing, values: typed })).toEqual(['s-1', 'edited']);
    expect(told({ report: sent, values: typed })).toEqual(['s-1', null]);
  });
});
