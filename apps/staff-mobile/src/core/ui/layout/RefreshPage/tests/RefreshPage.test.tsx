import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { type ScrollView, Text } from 'react-native';
import { t } from '@ab/mobile-kit';
import { RefreshPage } from '@/core/ui/layout/RefreshPage';

const pull = () => screen.getByTestId('refresh-page').props.refreshControl.props;

async function setup(refreshing = false) {
  const onBack = jest.fn();
  const onRefresh = jest.fn();
  await render(
    <RefreshPage
      title="My papers"
      subtitle="under it"
      onBack={onBack}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <Text>body</Text>
    </RefreshPage>,
  );
  return { onBack, onRefresh };
}

test('a title with a way back over its body', async () => {
  const { onBack } = await setup();
  expect(screen.getByRole('header', { name: 'My papers' })).toBeTruthy();
  expect(screen.getByText('under it')).toBeTruthy();
  expect(screen.getByText('body')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  expect(onBack).toHaveBeenCalledTimes(1);
});

test('pulling down reads again, and the spinner follows the read', async () => {
  const { onRefresh } = await setup(true);
  expect(pull().refreshing).toBe(true);
  await act(() => pull().onRefresh());
  expect(onRefresh).toHaveBeenCalledTimes(1);
});

test('a screen can bring its body back to the top', async () => {
  const body = createRef<ScrollView>();
  await render(
    <RefreshPage
      ref={body}
      title="Lessons"
      onBack={jest.fn()}
      refreshing={false}
      onRefresh={jest.fn()}
    >
      <Text>body</Text>
    </RefreshPage>,
  );
  expect(body.current?.scrollTo).toEqual(expect.any(Function));
});
