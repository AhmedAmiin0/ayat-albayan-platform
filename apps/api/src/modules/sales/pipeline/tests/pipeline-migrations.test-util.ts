/** The phase 5 migrations (docs/77-crm-pipeline-plan Tasks 2 and 8), in order. */
export const PIPELINE_MIGRATIONS = [
  '20261230000100_pipeline_cards.sql',
  '20261230000110_lead_status_event.sql',
  '20261230000120_lead_move.sql',
  '20261230000130_pipeline_tables.sql',
  '20261230000140_deal_cards.sql',
  '20261230000150_deal_writes.sql',
  '20261230000160_pipeline_manage.sql',
  '20261230000170_contact_deals.sql',
] as const;
