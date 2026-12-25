-- The live part makes its own tables here at its first start; it does not make the schema.
create schema if not exists _realtime authorization supabase_admin;
