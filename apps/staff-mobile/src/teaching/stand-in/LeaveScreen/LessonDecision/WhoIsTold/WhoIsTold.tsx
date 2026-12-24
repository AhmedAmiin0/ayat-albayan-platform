import { AppText, Note, Section, t, type, useTheme } from '@ab/mobile-kit';
import { familySentence } from '@/teaching/stand-in/leave-words';
import type { WhoIsToldProps } from './WhoIsTold.types';

/** Who hears of the choice, and the very words the family reads for a stand-in. */
export function WhoIsTold({ choice, row, teacher }: WhoIsToldProps) {
  const { color } = useTheme();
  const family = choice === 'stand_in' ? teacher : null;
  return (
    <>
      <Note>{t.hr.standIn.told[choice]}</Note>
      {family === null ? null : (
        <Section title={t.hr.phone.lessons.familyGets} testID="family-gets">
          <AppText
            style={{
              fontFamily: type.ui[400],
              fontSize: type.size.sm,
              lineHeight: type.lineHeight(type.size.sm),
              color: color.ink,
            }}
          >
            {familySentence(row, family)}
          </AppText>
          <Note>{t.hr.phone.lessons.leaveUnsaid}</Note>
        </Section>
      )}
    </>
  );
}
