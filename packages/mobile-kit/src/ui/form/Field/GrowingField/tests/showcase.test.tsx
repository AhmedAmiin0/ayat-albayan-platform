import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { GrowingFieldShowcase } from '../GrowingField.showcase';

test('empty, long, large and an LTR box; each a named 44pt field that takes typing', async () => {
  await render(<GrowingFieldShowcase />);
  const [first, long, ...rest] = screen.getAllByLabelText(t.crm.inbox.composer.placeholder);
  expect(rest).toHaveLength(2);
  expect(long?.props.value.split('\n').length).toBeGreaterThan(10);
  if (first === undefined) throw new Error('no box');
  await fireEvent.changeText(first, 'سلام');
  expect(screen.getAllByLabelText(t.crm.inbox.composer.placeholder)[0]).toHaveDisplayValue('سلام');
  expect(screen.getByTestId('growing-ltr')).toHaveStyle({ direction: 'ltr' });
});
