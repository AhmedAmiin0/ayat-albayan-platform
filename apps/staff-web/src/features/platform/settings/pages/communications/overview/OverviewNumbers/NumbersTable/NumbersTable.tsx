import type { NumberView } from '@ab/shared';
import { formatPhone } from '@ab/core';
import { Ltr, t, cn } from '@ab/web-kit';
import {
  CELL,
  TH,
} from '@/features/platform/settings/pages/communications/overview/overview-table';
import { NumberHealth } from '@/features/platform/settings/pages/communications/overview/OverviewNumbers/NumberHealth';

const h = t.communicationsHub;
const n = t.numbers;

const COLS = [n.chips.phone, n.fields.purpose, n.fields.provider, h.colHealth] as const;

export function NumbersTable({ numbers }: { numbers: NumberView[] }) {
  return (
    <div className="overflow-x-auto">
      <table aria-labelledby="overview-numbers" className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th scope="col" className={TH}>
              {n.fields.label}
            </th>
            {COLS.map((label) => (
              <th key={label} scope="col" className={TH}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {numbers.map((view) => (
            <tr key={view.id} data-number={view.id}>
              <th scope="row" className={cn(CELL, 'font-semibold')}>
                <bdi>{view.label}</bdi>
              </th>
              <td className={CELL}>
                {view.display_phone_e164 ? <Ltr>{formatPhone(view.display_phone_e164)}</Ltr> : '—'}
              </td>
              <td className={CELL}>{n.purpose[view.purpose]}</td>
              <td className={CELL}>{n.provider[view.provider]}</td>
              <td className={cn(CELL, 'text-xs')}>
                <NumberHealth view={view} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
