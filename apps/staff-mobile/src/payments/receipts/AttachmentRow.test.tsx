import { render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { AttachmentRow } from './AttachmentRow';
import type { Attachment } from './attachments';

const pdf = (name?: string): Attachment => ({
  kind: 'file',
  receipt: {
    uri: `file:///cache/${name ?? 'copy'}`,
    name,
    mime: 'application/pdf',
    bytes: new ArrayBuffer(0),
    size: 10,
  },
});
const text = {
  attachmentN: t.payments.attachmentN,
  attachmentRemove: t.payments.attachmentRemove,
};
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
  expect(said).toEqual([text.attachmentN.replace('{n}', '1'), text.attachmentRemove]);
});
