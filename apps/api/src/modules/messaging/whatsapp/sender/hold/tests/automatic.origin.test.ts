import { describe, expect, it } from 'vitest';
import { isAutomatic } from '@/modules/messaging/whatsapp/sender/hold/automatic';

// Automatic messages off: rows an automation or an answer wrote are held as well; a broadcast
// (sent because staff pressed send) and an api row are not.
const row = (origin_kind: string | null) => ({
  template_key: null,
  created_by: null,
  dedup_key: null,
  origin_kind,
});

describe('isAutomatic for rows a job wrote', () => {
  it.each(['automation', 'answer'])('%s rows are automatic', (kind) => {
    expect(isAutomatic(row(kind))).toBe(true);
  });

  it.each(['broadcast', 'api', null])('%s rows are not', (kind) => {
    expect(isAutomatic(row(kind))).toBe(false);
  });

  it('a row a person wrote is never automatic, whatever its origin says', () => {
    expect(isAutomatic({ ...row('automation'), created_by: 'staff-1' })).toBe(false);
  });
});
