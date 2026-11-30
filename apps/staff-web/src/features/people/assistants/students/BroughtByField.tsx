import { FormAlert, t } from '@ab/web-kit';
import { errorText } from '@/features/people/assistants/status';
import { BroughtByEditor } from './BroughtByEditor';
import { broughtSummary } from './brought-pick';
import { useBroughtByField } from './use-brought-by-field';

const B = t.assistants.brought;

/** Only an admin sets or changes it (R-ASST-01). */
export function BroughtByField({ studentId }: { studentId: string }) {
  const { data, value, changed, setPick, day, setDay, saved, save, submit, options, canWrite } =
    useBroughtByField(studentId);
  if (!data) return null;
  const { name, since } = broughtSummary(data);
  return (
    <section aria-label={B.title} className="mt-6 grid gap-3 border-t border-rule pt-4">
      <h2 className="font-display text-h4 font-bold">{B.title}</h2>
      <p className="text-sm text-ink-2">
        {name}
        {since && <span className="text-ink-3"> · {since}</span>}
      </p>
      {canWrite && (
        <BroughtByEditor
          value={value}
          setPick={setPick}
          options={options}
          day={day}
          setDay={setDay}
          changed={changed}
          pending={save.isPending}
          submit={submit}
          saved={saved}
        />
      )}
      <p className="text-xs text-ink-3">{B.hint}</p>
      {save.isError && <FormAlert>{errorText(save.error)}</FormAlert>}
    </section>
  );
}
