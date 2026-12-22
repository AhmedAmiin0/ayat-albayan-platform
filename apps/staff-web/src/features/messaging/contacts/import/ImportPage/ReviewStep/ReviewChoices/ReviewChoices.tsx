import { Field, Input, Select, t } from '@ab/web-kit';
import type { ReviewChoicesProps } from './ReviewChoices.types';

/** The import's tag and owner need no key beyond contacts.import; a new tag needs tags.manage. */
export function ReviewChoices(props: ReviewChoicesProps) {
  const S = t.crm.contacts.web.import;
  return (
    <div className="grid gap-3">
      <Field label={S.tag}>
        {(p) => (
          <Select {...p} value={props.choices.tagId} onChange={(e) => props.onTag(e.target.value)}>
            {props.tagOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {props.canNewTag && (
        <Field label={S.newTag}>
          {(p) => (
            <Input
              {...p}
              value={props.choices.newTag}
              maxLength={60}
              onChange={(e) => props.onNewTag(e.target.value)}
            />
          )}
        </Field>
      )}
      <Field label={S.owner}>
        {(p) => (
          <Select
            {...p}
            value={props.choices.owner}
            onChange={(e) => props.onOwner(e.target.value)}
          >
            {props.ownerOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </div>
  );
}
