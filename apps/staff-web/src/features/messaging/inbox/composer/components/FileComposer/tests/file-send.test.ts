import { describe, expect, it } from 'vitest';
import {
  captionBox,
  fileBody,
  fileErrorText,
  sentName,
} from '@/features/messaging/inbox/composer/components/FileComposer/file-send';

const pdf = new File(['x'], ' report.pdf ', { type: 'application/pdf' });
const send = { phone: '+966500000001', clientRequestId: 'r1', file: pdf, caption: '' };

describe('sentName', () => {
  it('keeps the last 200 characters of the trimmed name', () => {
    const long = new File(['x'], `${'a'.repeat(250)}.pdf`, { type: 'application/pdf' });
    expect(sentName(long)).toHaveLength(200);
    expect(sentName(long).endsWith('.pdf')).toBe(true);
    expect(sentName(pdf)).toBe('report.pdf');
  });

  it('falls back to the type for a blank name', () => {
    expect(sentName(new File(['x'], '  ', { type: 'image/png' }))).toBe('image/png');
  });
});

describe('fileBody', () => {
  it('leaves out an empty caption and a missing reply', () => {
    expect(fileBody(send, 'p/1')).toEqual({
      phone: send.phone,
      clientRequestId: 'r1',
      path: 'p/1',
      filename: 'report.pdf',
    });
  });

  it('adds the trimmed caption and the reply link', () => {
    const body = fileBody({ ...send, caption: ' hi ', replyTo: 'm1' }, 'p/1');
    expect(body).toMatchObject({ caption: 'hi', replyToMessageId: 'm1' });
  });
});

describe('fileErrorText', () => {
  it('words any failure', () => {
    expect(fileErrorText(new Error('x'))).toEqual(expect.any(String));
  });
});

describe('captionBox', () => {
  it('points at the error only when there is one', () => {
    expect(captionBox('e', 'id')).toEqual({ 'aria-invalid': true, 'aria-describedby': 'id' });
    expect(captionBox(null, 'id')).toEqual({
      'aria-invalid': undefined,
      'aria-describedby': undefined,
    });
  });
});
