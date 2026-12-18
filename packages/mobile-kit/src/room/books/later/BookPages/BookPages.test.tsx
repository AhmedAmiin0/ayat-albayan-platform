import { render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { aBookPage, MARKED_LINE } from '../testing';
import { BookPages } from './BookPages';

test('each page drawn, the legend, then one marked line per page', async () => {
  const second = aBookPage().with({ page: 15, marks: [] }).build();
  await render(<BookPages pages={[aBookPage().build(), second]} />);
  expect(screen.getAllByTestId('marked-page')).toHaveLength(2);
  expect(screen.getByText(t.bookPages.legend)).toBeTruthy();
  expect(screen.getByRole('header', { name: t.bookPages.marked })).toBeTruthy();
  expect(screen.getByText(MARKED_LINE)).toBeTruthy();
  expect(screen.getByText('نور البيان، صفحة 15')).toBeTruthy();
});
