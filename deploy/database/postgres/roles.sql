-- Runs once, inside the image's own first start, before its later files take the rights of a
-- superuser from «postgres». Every user gets a password of its own from compose.yml.
\set postgres `echo "$SET_PASSWORD_POSTGRES"`
\set dump `echo "$SET_PASSWORD_DUMP"`
\set counts `echo "$SET_PASSWORD_COUNTS"`
\set copy `echo "$SET_PASSWORD_COPY"`
\set auth `echo "$SET_PASSWORD_AUTH"`
\set rest `echo "$SET_PASSWORD_REST"`
\set storage `echo "$SET_PASSWORD_STORAGE"`

-- Migrations run as this one: what they make belongs to it, as at the provider.
alter role postgres with password :'postgres';
alter role supabase_auth_admin with password :'auth';
alter role authenticator with password :'rest';
alter role supabase_storage_admin with password :'storage';

-- Both readers see every row: under the row rules a count would be 0, not refused.
create role set_dump with login bypassrls password :'dump';
create role set_counts with login bypassrls password :'counts';
grant pg_read_all_data to set_dump;
-- Counts are asked of the platform's own tables: no password hash, renewal key or vault.
grant usage on schema public to set_counts;
alter default privileges for role postgres in schema public grant select on tables to set_counts;
alter role set_dump set default_transaction_read_only = on;
alter role set_counts set default_transaction_read_only = on;

-- For a second copy of the whole server. pg_hba.conf lets it into no database.
create role set_copy with login replication password :'copy';
