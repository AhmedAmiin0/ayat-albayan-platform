import { staffPaperStateSchema, type StaffPaper } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { z } from 'zod';
import { paperName, paperNote } from '@/account/staff/paper-words';
import type { HeldPaperRow } from './HeldPapers.types';

const look = z.object({
  tone: z.enum(['ok', 'act', 'bad', 'neutral']),
  glyph: z.enum(['fill', 'half', 'hollow', 'struck']),
});

const LOOKS = z
  .record(staffPaperStateSchema, look)
  .readonly()
  .decode({
    valid: { tone: 'ok', glyph: 'fill' },
    ending: { tone: 'act', glyph: 'half' },
    ended: { tone: 'bad', glyph: 'struck' },
    waiting: { tone: 'neutral', glyph: 'hollow' },
  });

export function paperRow(paper: StaffPaper, tz: string): HeldPaperRow {
  const name = paperName(paper);
  return {
    id: paper.id,
    name,
    note: paperNote(paper, tz),
    chip: { ...LOOKS[paper.state], label: t.hr.papers.states[paper.state] },
    hint: t.hr.phone.papers.open.replace('{kind}', name),
  };
}
