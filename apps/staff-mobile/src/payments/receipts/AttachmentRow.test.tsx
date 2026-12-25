import { render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '@ab/mobile-kit';
import { AttachmentRow } from './AttachmentRow';
import type { Attachment } from './attachments';

const pdf = (name?: string) => ({
  kind: 'file' as const,
  receipt: {
    uri: `file:///cache/${name ?? 'copy'}`,
    name,
    mime: 'application/pdf' as const,
    bytes: new ArrayBuffer(0),
    size: 10,
  },
});
const text = { attachmentN: t.payments.attachmentN };
const nth = (n: number) => text.attachmentN.replace('{n}', String(n));
const row = (item: Attachment, n = 1) => (
  <AttachmentRow key={n} item={item} n={n} text={text} onRemove={jest.fn()} />
);
const rows = (...names: string[]) => <>{names.map((name, i) => row(pdf(name), i + 1))}</>;

test('two PDFs are told apart by sight: each row shows its file’s name', async () => {
  await render(rows('تحويل محرم.pdf', 'تحويل صفر.pdf'));
  expect(screen.getByText('تحويل محرم.pdf')).toBeVisible();
  expect(screen.getByText('تحويل صفر.pdf')).toBeVisible();
});

test('a long name stays on one line and is cut before its ending', async () => {
  await render(row(pdf('transfer-slip-of-the-second-month.pdf')));
  const { props } = screen.getByText('transfer-slip-of-the-second-month.pdf');
  expect(props).toMatchObject({ numberOfLines: 1, ellipsizeMode: 'middle' });
});

test('a name keeps its own direction: in the Arabic app an English one sits at the left', async () => {
  await render(rows('تحويل محرم.pdf', 'slip.pdf'));
  expect(screen.getByText('تحويل محرم.pdf')).toHaveStyle({ textAlign: 'left' });
  expect(screen.getByText('slip.pdf')).toHaveStyle({ textAlign: 'right' });
});

test('a file that came without a name leaves no empty line', async () => {
  await render(row({ kind: 'chat', messageId: 'w1', path: 'a/b.jpg' }));
  const said = screen.getAllByText(/^/u).map((line) => String(line.props.children));
  expect(said).toEqual([nth(1), t.common.delete]);
});

/** What a screen reader stops on, in order: spoken names and plain lines outside them. */
const stops = () =>
  screen
    .getAllByText(/^/u)
    .map((line) => String(line.props.children))
    .filter((line) => !/^PDF$/u.test(line));

test('a file is said once: its tile stays silent beside the number and the name', async () => {
  await render(row(pdf('تحويل محرم.pdf')));
  expect(stops()).toEqual([nth(1), 'تحويل محرم.pdf', t.common.delete]);
  expect(screen.queryByRole('image')).toBeNull();
  expect(screen.queryByLabelText(/تحويل محرم/u)).toBeNull();
});

test('a photo is not said twice under its number', async () => {
  const photo: Attachment = { kind: 'file', receipt: { ...pdf('a').receipt, mime: 'image/jpeg' } };
  await render(row(photo));
  expect(screen.getByText(nth(1))).toBeTruthy();
  expect(screen.queryByLabelText(nth(1))).toBeNull();
});

test('the name has more room than the button, whose one short word is never cut', async () => {
  await render(row(pdf('تحويل محرم.pdf')));
  const width = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).flex;
  expect(width('attachment-name')).toBeGreaterThan(Number(width('attachment-remove')));
  const said = `${t.common.delete} · ${nth(1)}`;
  expect(within(screen.getByRole('button', { name: said })).getByText(t.common.delete)).toBeTruthy();
});

test('a PDF without a name is still said to be one', async () => {
  await render(row(pdf()));
  expect(screen.getByLabelText(t.payments.mobile.pdfPicked.replace('{name}', nth(1)))).toBeTruthy();
});
