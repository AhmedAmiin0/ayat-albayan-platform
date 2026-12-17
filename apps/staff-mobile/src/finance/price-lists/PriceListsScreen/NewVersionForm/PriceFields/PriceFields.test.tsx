import { PRICE_TABLE_V1 } from '@ab/money';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { draftOf } from '@/finance/price-lists/price-draft';
import { PriceFields } from './PriceFields';

const cellOf = (key: string): unknown =>
  StyleSheet.flatten(screen.getByTestId(`cell-${key}`).props.style);

test('weekly four lengths wrap two by two on a phone; three-length rows stay on one line', async () => {
  await render(
    <PriceFields
      table={PRICE_TABLE_V1}
      draft={draftOf(PRICE_TABLE_V1)}
      invalid={new Set()}
      onChange={jest.fn()}
    />,
  );
  expect(cellOf('weekly:90')).toMatchObject({ flexBasis: '45%', flexGrow: 1 });
  expect(cellOf('starter:30')).toMatchObject({ flex: 1 });
});
