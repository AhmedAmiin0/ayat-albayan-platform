import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space } from '../../../../theme';
import { Sheet } from '../Sheet.android';
import type { SheetProps } from '../Sheet.types';

const L = t.mobileRoom.leaveAsk;
const PADDED = {
  paddingTop: space[2],
  paddingBottom: space[6],
  paddingHorizontal: space[4],
  gap: space[3],
};

function draw(extra: Partial<SheetProps> = {}) {
  return render(
    <Sheet open onClose={jest.fn()} testID="demo" label={L.title} {...extra}>
      <Text>{L.body}</Text>
    </Sheet>,
  );
}

const root = () => screen.getByTestId('demo');
const inner = () => root().children[0];
const scroll = () => screen.getByTestId('demo-scroll');

test('fit: the padding sits on one inner view that shrinks under the capped root', async () => {
  await draw();
  expect(root().children).toHaveLength(1);
  expect(inner()).toHaveStyle({ ...PADDED, flexShrink: 1 });
});

test('fit: the rows scroll by default, so a menu past the cap keeps its last row', async () => {
  await draw();
  expect(scroll().parent).toBe(inner());
  expect(scroll().props.style).toEqual({ flexGrow: 0 });
  expect(scroll()).toHaveTextContent(L.body);
});

test('fit with a title: the heading stays above the scrolling rows', async () => {
  await draw({ title: L.title });
  const heading = screen.getByRole('header', { name: L.title });
  expect(heading.parent).toBe(inner());
  expect(scroll()).not.toHaveTextContent(L.title);
  expect(scroll()).toHaveTextContent(L.body);
});

test('fit, scroll off: the rows sit straight in the inner view, no sheet scroll', async () => {
  await draw({ scroll: false });
  expect(screen.queryByTestId('demo-scroll')).toBeNull();
  expect(screen.getByText(L.body).parent).toBe(inner());
});

test('large: the padded root holds the rows itself, with no scroll of its own', async () => {
  await draw({ size: 'large' });
  expect(root().props.style).toEqual({ ...PADDED, flexGrow: 1, height: 0 });
  expect(screen.queryByTestId('demo-scroll')).toBeNull();
  expect(screen.getByText(L.body).parent).toBe(root());
});

test('large, scroll: the body scrolls inside the filled root', async () => {
  await draw({ size: 'large', scroll: true });
  expect(scroll().parent).toBe(root());
  expect(scroll().props.style).toEqual({ flexGrow: 0 });
  expect(scroll()).toHaveTextContent(L.body);
});
