import { t } from '@ab/mobile-kit';
import { priceRows } from '@/finance/price-lists/price-draft';
import type { PriceFieldsProps } from './PriceFields.types';

const minutesText: Readonly<Record<string, string | undefined>> = t.pricing.durations;

/** One group per package, one field per lesson length; a refused field says why. */
export const fieldGroups = ({ table, draft, invalid }: PriceFieldsProps) =>
  priceRows(table).map((row) => {
    const name = t.pricing.packages[row.group].name;
    return {
      key: row.group,
      title: `${name} · ${t.pricing.packages[row.group].sessions}`,
      fields: row.cells.map((c) => {
        const label = minutesText[c.minutes] ?? c.minutes;
        return {
          key: c.key,
          label,
          hint: name,
          value: draft[c.key] ?? '',
          error: invalid.has(c.key)
            ? `${name} · ${label}: ${t.mobilePriceLists.fieldInvalid}`
            : null,
        };
      }),
    };
  });

// Weekly alone has four lengths: four fields in one phone row are too narrow to type in.
const HALF = { flexBasis: '45%', flexGrow: 1 } as const;
const FILL = { flex: 1 } as const;
const WIDE_ROW = 3;

/** Two fields a line in a row of four, else the row's fields share one line. */
export const cellStyle = (fieldsInRow: number) => (fieldsInRow > WIDE_ROW ? HALF : FILL);
