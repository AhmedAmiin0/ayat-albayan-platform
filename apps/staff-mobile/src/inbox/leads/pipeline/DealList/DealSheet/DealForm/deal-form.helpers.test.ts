import { t } from '@ab/mobile-kit';
import { contactItems, formErrors, hasErrors, openingStage } from './deal-form.helpers';

const D = t.crm.pipeline.deals;

test('a deal needs a contact and a title of at most 60 characters', () => {
  expect(formErrors(null, '  ')).toEqual({ contact: D.contactRequired, title: D.titleRequired });
  expect(formErrors('c', 'س'.repeat(61))).toEqual({ contact: null, title: D.titleTooLong });
  expect(hasErrors(formErrors('c', ''))).toBe(true);
  expect(hasErrors(formErrors(null, 'صفقة'))).toBe(true);
  expect(hasErrors(formErrors('c', 'صفقة'))).toBe(false);
});

test('opens on the stage on screen, else the first of the pipeline', () => {
  const stages = [{ id: 's1' }, { id: 's2' }];
  expect(openingStage({ stage: 's2', stages })).toBe('s2');
  expect(openingStage({ stage: null, stages })).toBe('s1');
  expect(openingStage({ stage: null, stages: [] })).toBe('');
});

test('a contact is offered by its name', () => {
  const sara = { id: 'c', name: 'سارة', phone: null };
  expect(contactItems([sara])).toEqual([{ value: 'c', label: 'سارة' }]);
});
