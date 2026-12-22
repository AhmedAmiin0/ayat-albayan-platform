import type { CrmTag } from '../../../messaging';

const BASE: CrmTag = {
  id: 'b1000000-0000-4000-8000-000000000001',
  name: 'مهتم',
  color: 0,
  archived: false,
  contacts: 0,
};

interface TagBuilder {
  named: (name: string) => TagBuilder;
  colored: (color: number) => TagBuilder;
  counting: (contacts: number) => TagBuilder;
  archived: () => TagBuilder;
  build: () => CrmTag;
}

/** A contact tag: `aTag().named('VIP').colored(3).build()`. */
export function aTag(tag: CrmTag = BASE): TagBuilder {
  return {
    named: (name) => aTag({ ...tag, name }),
    colored: (color) => aTag({ ...tag, color }),
    counting: (contacts) => aTag({ ...tag, contacts }),
    archived: () => aTag({ ...tag, archived: true }),
    build: () => tag,
  };
}
