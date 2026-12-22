import type { ChannelCard } from '@ab/shared';
import { counted } from '@ab/core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { ChannelCardBubble } from '../ChannelCardBubble';
import { ChannelCardBubbleShowcase } from '../ChannelCardBubble.showcase';

const ID = 'b1000000-0000-4000-8000-000000000001';
const AT = '2026-12-16T18:00:00.000Z';
const words = t.studentChannel.cards;
const request: ChannelCard = {
  ...{ type: 'reschedule_request', request_id: ID, lesson_id: ID, proposed_starts_at: AT },
};
const draw = (card: ChannelCard, more: object = {}) =>
  render(<ChannelCardBubble card={card} tz="Africa/Cairo" time="5:00" {...more} />);

test('the teacher accepts a request after one confirm step', async () => {
  const onAccept = jest.fn();
  await draw(request, { onAccept, onDecline: jest.fn() });
  await fireEvent.press(screen.getByText(words.accept));
  expect(onAccept).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText(words.accept));
  expect(onAccept).toHaveBeenCalledTimes(1);
});

test('the teacher declines a request with an optional note for the family', async () => {
  const onDecline = jest.fn();
  await draw(request, { onAccept: jest.fn(), onDecline });
  await fireEvent.press(screen.getByText(words.decline));
  await fireEvent.changeText(screen.getByLabelText(words.declineNote), 'سفر');
  await fireEvent.press(screen.getByText(words.declineSend));
  expect(onDecline).toHaveBeenCalledWith('سفر');
});

test('a lesson resource opens with a handler, and has no button without one', async () => {
  const card: ChannelCard = {
    type: 'lesson_resource',
    resource_id: ID,
    lesson_id: ID,
    kind: 'file',
  };
  await draw(card);
  expect(screen.queryByText(words.open)).toBeNull();
  const onOpen = jest.fn();
  await draw(card, { onOpen });
  await fireEvent.press(screen.getByText(words.open));
  expect(onOpen).toHaveBeenCalledTimes(1);
});

test('the family sees the request without answers; it reads whole with its time', async () => {
  await draw(request);
  expect(screen.queryByText(words.accept)).toBeNull();
  const label = screen.getByLabelText(new RegExp(words.rescheduleRequest));
  expect(label.props.accessibilityLabel).toMatch(/20:00|8:00|٨:٠٠/);
});

test('a lesson end shows its minutes; an invite opens only with a handler', async () => {
  await draw({ type: 'lesson_ended', lesson_id: ID, minutes: 45 });
  expect(screen.getByText(counted(words.lessonEnded, 45))).toBeOnTheScreen();
  const onOpen = jest.fn();
  await draw({ type: 'meeting_invite', meeting_id: ID, starts_at: null }, { onOpen });
  await fireEvent.press(screen.getByText(words.open));
  expect(onOpen).toHaveBeenCalledTimes(1);
});

test('the showcase: every card, two answered requests, one LTR row', async () => {
  await render(<ChannelCardBubbleShowcase />);
  expect(screen.getAllByTestId('channel-card')).toHaveLength(10);
  expect(screen.getAllByText(words.accept)).toHaveLength(2);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
