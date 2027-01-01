import type { Glyph, Tone } from '@ab/money';
import type { ReactNode } from 'react';

export interface DialogProps {
  /** Bold title; also the dialog's accessible name. */
  title: string;
  onClose: () => void;
  /** It can not be closed now, as while a save is on its way: the close button is off. */
  held?: boolean;
  children: ReactNode;
  description?: ReactNode;
  /** 40px glyph tile before the title, e.g. `{ tone: 'act', shape: 'hollow' }` (duplicate). */
  glyph?: { tone: Tone; shape: Glyph };
  /**
   * Buttons at the inline-end in the order ghost, secondary, primary. They render outside
   * `children`, so a form in the body submits via `<Button type="submit" form={formId}>`.
   */
  actions?: ReactNode;
  /** Short note at the inline-start of the footer. */
  hint?: ReactNode;
  className?: string;
  /**
   * A short confirm with no fields (delete, void, yes / no): on phones it stays a floating card at
   * the top instead of the full-screen sheet that forms get; the centred card from 640px.
   */
  compact?: boolean;
  /**
   * From 640px: `aside` (default) is a full-height panel at the inline-end for forms; `center` the
   * floating card, for wide or visual content (side-by-side comparison, receipt, media picker);
   * `sheet` a bottom sheet on phones (one short editor) and the floating card from 640px.
   */
  layout?: 'aside' | 'center' | 'sheet';
  /** Aside only: a 720px panel instead of 520px, for big two-column forms. */
  wide?: boolean;
}
