import type { TablesInsert } from '@ab/db';
import type { TemplateParams } from '@ab/shared';

/** A `messages` insert; no template of a renewal carries a document. */
export type RenewalMessage = Omit<TablesInsert<'messages'>, 'template_params'> & {
  template_params?: Omit<TemplateParams, 'document'>;
};
