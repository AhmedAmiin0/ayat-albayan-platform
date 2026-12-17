import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { RequestAnswer } from '../RequestAnswer';
import { RequestAnswerShowcase } from '../RequestAnswer.showcase';

const w = t.studentChannel.cards;
const draw = async (pending = false) => {
  const onAccept = jest.fn();
  const onDecline = jest.fn();
  await render(<RequestAnswer onAccept={onAccept} onDecline={onDecline} pending={pending} />);
  return { onAccept, onDecline };
};

test('accept asks once before it moves the lesson', async () => {
  const { onAccept } = await draw();
  await fireEvent.press(screen.getByText(w.accept));
  expect(onAccept).not.toHaveBeenCalled();
  expect(screen.getByText(w.confirmAccept)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(w.accept));
  expect(onAccept).toHaveBeenCalledTimes(1);
});

test('cancelling the confirm sends nothing and returns to both answers', async () => {
  const { onAccept } = await draw();
  await fireEvent.press(screen.getByText(w.accept));
  await fireEvent.press(screen.getByText(t.common.cancel));
  expect(onAccept).not.toHaveBeenCalled();
  expect(screen.getByText(w.decline)).toBeOnTheScreen();
});

test('decline takes an optional note, trimmed; none sends an empty one', async () => {
  const { onDecline } = await draw();
  await fireEvent.press(screen.getByText(w.decline));
  await fireEvent.changeText(screen.getByLabelText(w.declineNote), '  مشغول  ');
  await fireEvent.press(screen.getByText(w.declineSend));
  await fireEvent.press(screen.getByText(w.decline));
  await fireEvent.changeText(screen.getByLabelText(w.declineNote), '');
  await fireEvent.press(screen.getByText(w.declineSend));
  expect(onDecline.mock.calls).toEqual([['مشغول'], ['']]);
});

test('an answer on its way disables both answers', async () => {
  await draw(true);
  expect(screen.getByRole('button', { name: w.accept })).toBeDisabled();
  expect(screen.getByRole('button', { name: w.decline })).toBeDisabled();
});

test('the showcase: two rows of answers and an LTR row', async () => {
  await render(<RequestAnswerShowcase />);
  expect(screen.getAllByText(w.accept)).toHaveLength(3);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
