import { t } from '../../../../lib/i18n/i18n';
import { wordRow } from './book-save.helpers';

it('a word mark row counts the word from one and names the half and kind', () => {
  const mark = { id: 'm', b: 'b', v: 'v', p: 1, n: 3, h: 0, w: 0, l: null, k: 'note', note: null };
  const row = wordRow({ ...mark, h: 0, k: 'note' });
  expect(row.label).toContain(t.bookReport.halves.sadr);
  expect(row.label).toContain(t.mushaf.kinds.note);
  expect(row.label).not.toContain('{');
  expect(row).toMatchObject({ id: 'm', kind: 'note' });
});
