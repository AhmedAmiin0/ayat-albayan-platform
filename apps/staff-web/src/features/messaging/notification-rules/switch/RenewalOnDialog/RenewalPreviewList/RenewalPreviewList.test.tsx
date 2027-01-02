import type { RenewalPreview, RenewalVerdict } from '@ab/shared';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  previewOf,
  previewRow,
} from '@/features/messaging/notification-rules/switch/RenewalOnDialog/tests/preview.fixture';
import { RenewalPreviewList } from './RenewalPreviewList';

const P = t.paymentLinks.auto.preview;

function show(over: Partial<RenewalPreview>) {
  const read = { data: previewOf(over), isPending: false, isError: false, error: null };
  render(<RenewalPreviewList preview={{ ...read, refetch: vi.fn() }} />);
}
const child = (name: string, verdict: RenewalVerdict) =>
  previewRow({ subscription_id: name, student: { id: name, name }, verdict });
const MIXED = [
  child('سلمى', 'price'),
  child('ليان', 'send'),
  child('هند', 'renewed'),
  child('نورة', 'send'),
  child('ريم', 'left'),
];
const names = (kind: keyof typeof P.counts) =>
  within(screen.getByRole('region', { name: P.counts[kind] }))
    .getAllByRole('heading', { level: 4 })
    .map((h) => h.textContent);

describe('RenewalPreviewList: what would have happened, in three groups', () => {
  it('the numbers stand on top, and nobody of the list gets anything now', () => {
    show({ rows: MIXED });
    expect(screen.getByText(P.listIntro)).toBeTruthy();
    const line = `${P.counts.send}: 2 · ${P.counts.asks}: 1 · ${P.counts.silent}: 2`;
    expect(screen.getByText(line)).toBeTruthy();
  });

  it('who would have got it, then who needs a person, then the rest, each in its order', () => {
    show({ rows: MIXED });
    const groups = screen.getAllByRole('region').map((g) => g.getAttribute('aria-labelledby'));
    const titles = groups.map((id) => document.getElementById(id ?? '')?.textContent);
    expect(titles).toEqual([P.counts.send, P.counts.asks, P.counts.silent]);
    expect([names('send'), names('asks'), names('silent')]).toEqual([
      ['ليان', 'نورة'],
      ['سلمى'],
      ['هند', 'ريم'],
    ]);
  });

  it('a group without a package has no title', () => {
    show({ rows: [child('ليان', 'send')] });
    expect(screen.getAllByRole('region')).toHaveLength(1);
  });

  it('a list that was cut says how many there are', () => {
    show({ rows: MIXED, total: 61 });
    expect(screen.getByText(P.notAllShown.replace('{total}', '61'))).toBeTruthy();
  });

  it('a whole list does not', () => {
    show({ rows: MIXED, total: 5 });
    expect(screen.queryByText(P.notAllShown.replace('{total}', '5'))).toBeNull();
  });
});
