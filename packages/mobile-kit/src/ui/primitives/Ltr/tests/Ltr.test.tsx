import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Ltr } from '../Ltr';
import { ltr } from '../ltr.helpers';

test('an isolated, one-line, tabular left-to-right island that keeps the caller style', async () => {
  await render(<Ltr style={{ color: 'red' }}>+966 55 214 7730</Ltr>);
  const text = screen.getByText(ltr('+966 55 214 7730'));
  expect(text.props.numberOfLines).toBe(1);
  expect(StyleSheet.flatten(text.props.style)).toMatchObject({
    writingDirection: 'ltr',
    fontVariant: ['tabular-nums'],
    color: 'red',
  });
});
