import { Pill, t } from '@ab/web-kit';
import type { RemindersProps } from './Reminders.types';

export function Reminders({ texts }: RemindersProps) {
  if (texts.length === 0) return <>{t.hr.paperKinds.noReminder}</>;
  return (
    <>
      {texts.map((text) => (
        <Pill key={text} tone="neutral">
          {text}
        </Pill>
      ))}
    </>
  );
}
