import { t, type, useTheme, AppText, ErrorLine } from '@ab/mobile-kit';
import type { RatingNotesProps } from './RatingNotes.types';

export function RatingNotes(p: RatingNotesProps) {
  const { color } = useTheme();
  const note = { fontFamily: type.ui[500], fontSize: type.size.xs, color: color.ink2 };
  return (
    <>
      {p.notApproved ? <AppText style={note}>{t.inbox.rating.notApproved}</AppText> : null}
      {p.templatesFailed ? <ErrorLine message={t.mobileLeads.ratingTemplatesFailed} /> : null}
      {p.hint ? <AppText style={note}>{t.mobileLeads.ratingHint}</AppText> : null}
      {p.sent === null ? null : (
        <AppText accessibilityLiveRegion="polite" style={note}>
          {p.sent}
        </AppText>
      )}
      {p.failed === null ? null : <ErrorLine message={p.failed} />}
      {p.sendError === null ? null : <ErrorLine message={p.sendError} />}
    </>
  );
}
