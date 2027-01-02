import { AppText, Note, Section, t, type, useTheme } from '@ab/mobile-kit';
import type { WhoIsToldProps } from './WhoIsTold.types';

/** Who hears of the choice, and the very words the family reads for a stand-in. */
export function WhoIsTold({ told }: WhoIsToldProps) {
  const { color } = useTheme();
  return (
    <>
      <Note>{told.line}</Note>
      {told.family === null ? null : (
        <Section title={t.hr.phone.lessons.familyGets} testID="family-gets">
          <AppText
            style={{
              fontFamily: type.ui[400],
              fontSize: type.size.sm,
              lineHeight: type.lineHeight(type.size.sm),
              color: color.ink,
            }}
          >
            {told.family}
          </AppText>
          <Note>{t.hr.phone.lessons.leaveUnsaid}</Note>
        </Section>
      )}
    </>
  );
}
