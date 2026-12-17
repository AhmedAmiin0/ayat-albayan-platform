import { formatPhone } from '@ab/core';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Ltr, ltr } from '../../../primitives/Ltr';
import { ScreenHeader } from '../ScreenHeader';

test('one Amiri header, a subtitle, the small mark by default', async () => {
  await render(<ScreenHeader title="الطلاب" subtitle="عرض 25 من 107" />);
  expect(screen.getByRole('header', { name: 'الطلاب' })).toBeTruthy();
  expect(screen.getByText('عرض 25 من 107')).toBeTruthy();
  expect(screen.getByTestId('mark-small', { includeHiddenElements: true })).toBeTruthy();
});

test('trailing replaces the mark', async () => {
  await render(<ScreenHeader title="المزيد" trailing={<Text>x</Text>} />);
  expect(screen.getByText('x')).toBeTruthy();
  expect(screen.queryByTestId('mark-small', { includeHiddenElements: true })).toBeNull();
});

test('Ltr isolates a phone so RTL cannot reorder its groups', async () => {
  await render(<Ltr>{formatPhone('+966552147730')}</Ltr>);
  const text = screen.getByText(ltr('+966 55 214 7730'));
  expect(text).toHaveStyle({ writingDirection: 'ltr', fontVariant: ['tabular-nums'] });
  expect(ltr('AB-0183')).toBe('⁦AB-0183⁩');
});

test('the title never wraps: one line that shrinks to fit (owner 2026-10-27)', async () => {
  await render(<ScreenHeader title="Conversations" trailing={<Text>x</Text>} />);
  const title = screen.getByRole('header', { name: 'Conversations' });
  expect(title.props.numberOfLines).toBe(1);
  expect(title.props.adjustsFontSizeToFit).toBe(true);
  expect(title.props.minimumFontScale).toBe(0.7);
});

test('leading sits before the title (the inline-start), the mark stays at the end', async () => {
  await render(<ScreenHeader title="الاجتماعات" leading={<Text>back</Text>} />);
  const [first] = screen.getAllByText(/back|الاجتماعات/);
  expect(first?.props.children).toBe('back');
  expect(screen.getByTestId('mark-small', { includeHiddenElements: true })).toBeTruthy();
});

test('a count the API returned follows the title; none while it loads', async () => {
  await render(<ScreenHeader title="الطلاب" count={107} />);
  expect(screen.getByText(' · 107')).toBeTruthy();
  await render(<ScreenHeader title="الطلاب" />);
  expect(screen.queryByText(/ · /)).toBeNull();
});
