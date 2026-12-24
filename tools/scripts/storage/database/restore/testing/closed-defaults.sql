-- A new project where nobody ticked the box «Grant API access to new tables automatically». Run
-- just before sql/new-project.sql: the comparison is then red for each right that file forgets.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;
