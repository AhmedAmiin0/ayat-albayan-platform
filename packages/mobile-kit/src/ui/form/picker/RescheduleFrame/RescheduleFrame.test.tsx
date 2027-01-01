import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space } from '../../../../theme';
import { RescheduleFrame } from './RescheduleFrame';

test('open: the default title, the form inside, close answers', async () => {
  const onClose = jest.fn();
  await render(
    <RescheduleFrame open onClose={onClose}>
      <Text>form</Text>
    </RescheduleFrame>,
  );
  expect(screen.getByText(t.lessons.rescheduleTitle)).toBeTruthy();
  expect(screen.getByText('form')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('a given title replaces the default one', async () => {
  await render(
    <RescheduleFrame open title="طلب نقل" onClose={jest.fn()}>
      <Text>form</Text>
    </RescheduleFrame>,
  );
  expect(screen.getByText('طلب نقل')).toBeTruthy();
  expect(screen.queryByText(t.lessons.rescheduleTitle)).toBeNull();
});

test('closed: nothing is shown', async () => {
  await render(
    <RescheduleFrame open={false} onClose={jest.fn()}>
      <Text>form</Text>
    </RescheduleFrame>,
  );
  expect(screen.queryByText('form')).toBeNull();
});

test('the reason field and Save scroll above the keyboard (both apps, Android edge to edge)', async () => {
  await render(
    <RescheduleFrame open onClose={jest.fn()}>
      <Text>form</Text>
    </RescheduleFrame>,
  );
  expect(screen.getByTestId('reschedule-scroll').props.bottomOffset).toBe(space[4]);
});
