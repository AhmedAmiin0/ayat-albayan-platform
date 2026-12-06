import { Button, Field, FormAlert, Input, t } from '@ab/web-kit';
import type { AddCategoryProps } from './AddCategory.types';
import { useAddCategory } from './use-add-category';

export function AddCategory(props: AddCategoryProps) {
  const { form, open, onOpen, onAdd, off, refusal } = useAddCategory(props);
  if (!open)
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="justify-self-start"
        onClick={onOpen}
      >
        {t.finance.addCategory}
      </Button>
    );
  return (
    <div className="grid gap-3 rounded-md border border-rule p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <form.AppField name="labelAr">
        {(f) => <f.TextField label={t.finance.categoryName} />}
      </form.AppField>
      <form.Field name="key">
        {(f) => (
          <Field label={t.finance.categoryKey} hint={t.finance.categoryKeyHint}>
            {(p) => (
              <Input
                {...p}
                dir="ltr"
                value={f.state.value}
                onChange={(e) => f.handleChange(e.target.value.trim().toLowerCase())}
              />
            )}
          </Field>
        )}
      </form.Field>
      <Button type="button" variant="secondary" disabled={off} onClick={onAdd}>
        {t.common.add}
      </Button>
      {refusal && <FormAlert className="sm:col-span-3">{refusal}</FormAlert>}
    </div>
  );
}
