import { render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { Text } from 'react-native';
import { space } from '../../../../theme';
import { SheetBody } from './SheetBody';

function draw(extra: { title?: string; scroll?: boolean } = {}) {
  const titleRef = createRef<Text>();
  const view = render(
    <SheetBody testID="demo" titleRef={titleRef} {...extra}>
      <Text>صف</Text>
    </SheetBody>,
  );
  return { titleRef, view };
}

test('a title is the header the reader lands on, above the rows', async () => {
  const { titleRef, view } = draw({ title: 'المشاركون' });
  await view;
  expect(screen.getByRole('header', { name: 'المشاركون' })).toBeTruthy();
  expect(titleRef.current).not.toBeNull();
  expect(screen.getByText('صف')).toBeTruthy();
});

test('no title: the rows alone, straight in the sheet', async () => {
  await draw().view;
  expect(screen.queryByRole('header')).toBeNull();
  expect(screen.queryByTestId('demo-scroll')).toBeNull();
  expect(screen.getByText('صف')).toBeTruthy();
});

test('scroll: the rows sit in a scroll view that only grows to them, a gap between', async () => {
  await draw({ scroll: true }).view;
  const scroll = screen.getByTestId('demo-scroll');
  expect(scroll.props.style).toEqual({ flexGrow: 0 });
  expect(scroll.props.contentContainerStyle).toEqual({ gap: space[3] });
  expect(scroll).toHaveTextContent('صف');
});

test('scroll: a tap on a row acts while the keyboard is up, not only closes it', async () => {
  await draw({ scroll: true }).view;
  expect(screen.getByTestId('demo-scroll').props.keyboardShouldPersistTaps).toBe('handled');
});
