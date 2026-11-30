import { describe, expect, it } from 'vitest';
import { valuesPanels } from './values-panels';

const base = {
  all: false,
  rowCount: 3,
  loading: false,
  busy: false,
  failed: false,
  customFailed: false,
};

const shown = (input: typeof base) =>
  Object.entries(valuesPanels(input))
    .filter(([, on]) => on)
    .map(([id]) => id);

describe('valuesPanels', () => {
  it('a group with rows shows only the table', () => {
    expect(shown(base)).toEqual(['table']);
  });

  it('a failed settings load shows only its error, whatever else is true', () => {
    expect(shown({ ...base, failed: true, customFailed: true, rowCount: 0 })).toEqual([
      'loadError',
    ]);
  });

  it('a failed custom load replaces the table with its own error', () => {
    expect(shown({ ...base, customFailed: true })).toEqual(['customError']);
  });

  it('a search with no results shows the empty state and no clear link', () => {
    expect(shown({ ...base, all: true, rowCount: 0 })).toEqual(['empty']);
  });

  it('a search with results shows the table and the clear link', () => {
    expect(shown({ ...base, all: true })).toEqual(['table', 'clear']);
  });

  it('an empty search still loading shows the table, not the empty state', () => {
    expect(shown({ ...base, all: true, rowCount: 0, loading: true, busy: true })).toEqual([
      'table',
      'clear',
    ]);
  });

  it('an empty group shows its empty state once nothing is loading', () => {
    expect(shown({ ...base, rowCount: 0 })).toEqual(['groupEmpty']);
    expect(shown({ ...base, rowCount: 0, busy: true })).toEqual(['table']);
  });

  it('an empty group with a failed custom load shows only the custom error', () => {
    expect(shown({ ...base, rowCount: 0, customFailed: true })).toEqual(['customError']);
  });

  it('an empty search with a failed custom load shows both the error and the empty state', () => {
    expect(shown({ ...base, all: true, rowCount: 0, customFailed: true })).toEqual([
      'customError',
      'empty',
    ]);
  });
});
