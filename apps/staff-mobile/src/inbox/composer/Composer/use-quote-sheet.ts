import { usePermissions } from '@ab/mobile-kit';
import { useState } from 'react';
import type { QuoteSheetInput } from './Composer.types';

/** A price quote is for staff who read pricing. */
export function useQuoteSheet({ phone, staff, open }: QuoteSheetInput) {
  const can = usePermissions();
  const [quoting, setQuoting] = useState(false);
  const allowed = staff && can('pricing.read');
  return {
    onQuote: allowed ? () => setQuoting(true) : undefined,
    sheet: quoting ? { phone, open, onClose: () => setQuoting(false) } : null,
  };
}
