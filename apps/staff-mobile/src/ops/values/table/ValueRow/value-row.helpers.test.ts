import { t } from '@ab/mobile-kit';
import { rowName } from './value-row.helpers';

const edit = (label: string, value: string) =>
  t.mobileValues.edit.replace('{label}', label).replace('{value}', value);

test('an editable row reads as its edit action; a plain one as label and value', () => {
  expect(rowName({ label: 'أ', value: '5', editable: true })).toBe(edit('أ', '5'));
  expect(rowName({ label: 'أ', value: '5', editable: false })).toBe('أ: 5');
});

test('a row being saved adds the saving word after the name', () => {
  expect(rowName({ label: 'أ', value: '5', editable: false, saving: true })).toBe(
    `أ: 5${t.common.listSeparator}${t.settingsValues.saving}`,
  );
});
