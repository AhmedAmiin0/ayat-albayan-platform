import { defineRoute } from '@ab/core';
import {
  crmImportParamsSchema,
  crmImportSchema,
  crmImportSettingsSchema,
  crmImportUploadSchema,
} from './contact-import.schemas';
import {
  crmCatalogParamsSchema as params,
  crmFieldCreateSchema,
  crmFieldPatchSchema,
  crmFieldSchema,
  crmFieldsSchema,
  crmTagCreateSchema,
  crmTagPatchSchema,
  crmTagSchema,
  crmTagsSchema,
} from './contact-tags.schemas';
import {
  crmSavedViewCreateSchema,
  crmSavedViewPatchSchema,
  crmSavedViewSchema,
  crmSavedViewsSchema,
} from './contact-views.schemas';

const tags = ['contacts'] as const;
const reader = { permissions: ['contacts.read'], tags } as const;
const tagger = { permissions: ['tags.manage'], tags } as const;
const fielder = { permissions: ['fields.manage'], tags } as const;
const importer = { permissions: ['contacts.import'], tags } as const;

/** Tags, fields and the caller's own saved views. Archived ones are listed with a flag. */
export const crmContactsCatalogRoutes = {
  tags: defineRoute({ method: 'GET', path: '/crm/tags', response: crmTagsSchema, ...reader }),
  addTag: defineRoute({
    method: 'POST',
    path: '/crm/tags',
    body: crmTagCreateSchema,
    response: crmTagSchema,
    ...tagger,
  }),
  editTag: defineRoute({
    method: 'PATCH',
    path: '/crm/tags/:id',
    params,
    body: crmTagPatchSchema,
    response: crmTagSchema,
    ...tagger,
  }),
  fields: defineRoute({ method: 'GET', path: '/crm/fields', response: crmFieldsSchema, ...reader }),
  addField: defineRoute({
    method: 'POST',
    path: '/crm/fields',
    body: crmFieldCreateSchema,
    response: crmFieldSchema,
    ...fielder,
  }),
  editField: defineRoute({
    method: 'PATCH',
    path: '/crm/fields/:id',
    params,
    body: crmFieldPatchSchema,
    response: crmFieldSchema,
    ...fielder,
  }),
  views: defineRoute({
    method: 'GET',
    path: '/crm/contact-views',
    response: crmSavedViewsSchema,
    ...reader,
  }),
  addView: defineRoute({
    method: 'POST',
    path: '/crm/contact-views',
    body: crmSavedViewCreateSchema,
    response: crmSavedViewSchema,
    ...reader,
  }),
  /** Another person's view is 404. */
  renameView: defineRoute({
    method: 'PATCH',
    path: '/crm/contact-views/:id',
    params,
    body: crmSavedViewPatchSchema,
    response: crmSavedViewSchema,
    ...reader,
  }),
  removeView: defineRoute({
    method: 'DELETE',
    path: '/crm/contact-views/:id',
    params,
    response: 'empty',
    ...reader,
  }),
};

/** The CSV import wizard (contacts.import): upload → map and preview → run → report. */
export const crmContactsImportRoutes = {
  /** 201; 400 file_too_large, too_many_rows, not_csv or empty_file. Nothing is imported yet. */
  upload: defineRoute({
    method: 'POST',
    path: '/crm/contact-imports',
    body: crmImportUploadSchema,
    response: crmImportSchema,
    ...importer,
  }),
  /** 200 with the summary; the same code as the run, so the numbers match. */
  preview: defineRoute({
    method: 'PUT',
    path: '/crm/contact-imports/:id',
    params,
    body: crmImportSettingsSchema,
    response: crmImportSchema,
    ...importer,
  }),
  /** 202; a second click or a retry adds nothing twice. */
  run: defineRoute({
    method: 'POST',
    path: '/crm/contact-imports/:id/run',
    params: crmImportParamsSchema,
    response: crmImportSchema,
    ...importer,
  }),
  one: defineRoute({
    method: 'GET',
    path: '/crm/contact-imports/:id',
    params: crmImportParamsSchema,
    response: crmImportSchema,
    ...importer,
  }),
  /** The invalid rows' download: every cell escaped against formulas. */
  invalid: defineRoute({
    method: 'GET',
    path: '/crm/contact-imports/:id/invalid.csv',
    params: crmImportParamsSchema,
    response: 'file',
    ...importer,
  }),
};
