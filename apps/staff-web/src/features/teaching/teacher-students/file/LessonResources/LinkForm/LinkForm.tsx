import { Button, Field, FormAlert, Input } from '@ab/web-kit';
import type { LinkFormProps } from './LinkForm.types';
import { useLinkForm } from './use-link-form';

/** «Add a link»: a title and an https address. */
export function LinkForm(p: LinkFormProps) {
  const v = useLinkForm(p);
  return (
    <form aria-label={v.words.addLink} className="grid gap-2" onSubmit={v.submit}>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-40 flex-1">
          <Field label={v.words.linkTitle}>
            {(f) => (
              <Input
                {...f}
                value={v.title}
                maxLength={120}
                onChange={(e) => v.setTitle(e.target.value)}
              />
            )}
          </Field>
        </div>
        <div className="min-w-40 flex-1">
          <Field label={v.words.linkUrl}>
            {(f) => (
              <Input
                {...f}
                type="url"
                dir="ltr"
                placeholder={v.words.linkHint}
                value={v.url}
                onChange={(e) => v.setUrl(e.target.value)}
              />
            )}
          </Field>
        </div>
        <Button type="submit" variant="secondary" disabled={v.pending}>
          {v.words.save}
        </Button>
      </div>
      {v.error && <FormAlert>{v.error}</FormAlert>}
    </form>
  );
}
