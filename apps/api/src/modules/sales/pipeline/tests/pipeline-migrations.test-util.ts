/** The phase 5 migrations (docs/77-crm-pipeline-plan Tasks 2 and 8), in order. */
export const PIPELINE_MIGRATIONS = [
  '20270102000100_pipeline_cards.sql',
  '20270102000110_lead_status_event.sql',
  '20270102000120_lead_move.sql',
  '20270102000130_pipeline_tables.sql',
  '20270102000140_deal_cards.sql',
  '20270102000150_deal_writes.sql',
  '20270102000160_pipeline_manage.sql',
  '20270102000170_contact_deals.sql',
] as const;
