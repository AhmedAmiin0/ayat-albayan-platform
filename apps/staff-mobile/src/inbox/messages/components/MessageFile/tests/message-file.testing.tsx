import type { MessageView } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import type { MockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { MessageBubble } from '@/inbox/messages/components/MessageBubble';
import { message, PHONE } from '@/inbox/shared/thread-fixtures';

export const PATH = '/threads/%2B966552147730/messages/f1/file';
export const SIGNED = 'https://storage.test/wa-media/f1.jpg?token=x';
export const kind = t.inbox.media;
export const row = (fields: Partial<MessageView>) =>
  message({ id: 'f1', direction: 'inbound', status: 'delivered', body: null, ...fields });
export const show = (m: MessageView) =>
  renderWithQuery(<MessageBubble message={m} phone={PHONE} />);
export const press = (label: string) =>
  fireEvent.press(screen.getByRole('button', { name: label }));
export const openURL = jest.spyOn(Linking, 'openURL');
/**
 * A PDF's page 1: no preview (422), so the bubble keeps today's opener (PdfPreview.test.tsx has
 * the card).
 */
const PDF_1 = '/threads/%2B966552147730/messages/f1/pdf/1';
const noPreview = () => Promise.reject(new ApiError(422, { code: 'pdf_no_preview' }));
const nothing = () => Promise.resolve(null);
/** W6 answers `file`; the bubble's other reads (/auth/me for its actions) get nothing. */
export const serveWith = (api: MockCall) => (file: () => Promise<unknown>) => {
  const answers: Record<string, () => Promise<unknown>> = { [PATH]: file, [PDF_1]: noPreview };
  api.onRead(({ path }) => (answers[path] ?? nothing)());
};
/** The PDF card has no preview of its own, so the existing opener stays. */
export const pdfOpener = () =>
  screen.findByRole('button', { name: t.inbox.viewMedia.replace('{kind}', kind.document) });
