import { AppText, EmptyState, t, type, useTheme } from '@ab/mobile-kit';

/** Lessons are not recorded: only an earlier lesson's shared recording can show here. */
export function Empty({ name }: { name: string }) {
  const { color } = useTheme();
  const note = { fontSize: type.size.sm, color: color.ink3, textAlign: 'center' as const };
  return (
    <>
      <EmptyState title={t.lessonFiles.empty} />
      <AppText style={note}>{t.lessonFiles.emptyShared.replace('{name}', name)}</AppText>
      <AppText style={note}>{t.lessonFiles.emptyNote}</AppText>
    </>
  );
}
