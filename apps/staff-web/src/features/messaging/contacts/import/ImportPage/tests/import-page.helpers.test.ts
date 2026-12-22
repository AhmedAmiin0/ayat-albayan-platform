import type { CrmImport } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  fileProblem,
  settingsOf,
  stepOf,
  targetOf,
  targetValue,
} from '@/features/messaging/contacts/import/ImportPage/import-page.helpers';
import { anImport } from '@/features/messaging/contacts/testing/contacts-fixture';

const FIELD = 'f0000000-0000-4000-8000-000000000001';
const PERSON = 'b1000000-0000-4000-8000-000000000003';

describe('import choices', () => {
  it('a target and its option value go both ways', () => {
    expect(targetValue({ kind: 'phone' })).toBe('phone');
    expect(targetValue({ kind: 'field', field_id: FIELD })).toBe(`field:${FIELD}`);
    expect(targetOf(`field:${FIELD}`)).toEqual({ kind: 'field', field_id: FIELD });
    expect(targetOf('ignore')).toEqual({ kind: 'ignore' });
    expect(() => targetOf('nonsense')).toThrow();
  });

  it('the PUT body: none, auto or one person; the tag as chosen', () => {
    const choices = {
      mapping: [{ kind: 'name' as const }],
      rule: 'fill' as const,
      country: 'EG' as const,
      tagId: '',
      newTag: '',
      owner: 'auto',
    };
    expect(settingsOf(choices)).toEqual({
      mapping: [{ kind: 'name' }],
      rule: 'fill',
      country: 'EG',
      tag_id: null,
      tag_name: null,
      owner: { kind: 'auto' },
    });
    expect(settingsOf({ ...choices, owner: PERSON }).owner).toEqual({
      kind: 'profile',
      profile_id: PERSON,
    });
    expect(settingsOf({ ...choices, owner: 'none' }).owner).toEqual({ kind: 'none' });
  });

  it('a picked tag goes as its id, a typed one as its name (the run finds or makes it)', () => {
    const choices = {
      mapping: [{ kind: 'phone' as const }],
      rule: 'fill' as const,
      country: 'SA' as const,
      tagId: PERSON,
      newTag: '',
      owner: 'none',
    };
    expect(settingsOf(choices)).toMatchObject({ tag_id: PERSON, tag_name: null });
    expect(settingsOf({ ...choices, newTag: ' مهتم ' })).toMatchObject({
      tag_id: null,
      tag_name: 'مهتم',
    });
  });
});

describe('fileProblem: the server checks made before the upload', () => {
  it.each([
    [{ name: 'list.txt', size: 10 }, 'not_csv'],
    [{ name: 'list.csv', size: 0 }, 'empty_file'],
    [{ name: 'list.CSV', size: 5 * 1024 * 1024 + 1 }, 'file_too_large'],
    [{ name: 'list.csv', size: 10 }, null],
  ])('%j → %s', (file, code) => {
    expect(fileProblem(file)).toBe(code);
  });
});

describe('stepOf: the step an import shows', () => {
  const imp = (status: CrmImport['status']) => anImport({ status });
  it('no import is the upload; a run started, ended or failed is the run', () => {
    expect(stepOf({ imp: null, open: false, chosen: 'review' })).toBe('upload');
    for (const status of ['running', 'finished', 'failed'] as const)
      expect(stepOf({ imp: imp(status), open: true, chosen: 'map' })).toBe('run');
    expect(stepOf({ imp: imp('previewed'), open: true, chosen: 'review' })).toBe('review');
    expect(stepOf({ imp: null, open: true, chosen: 'map' })).toBe('map');
  });
});
