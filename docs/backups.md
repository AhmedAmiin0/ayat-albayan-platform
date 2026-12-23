# Database copy outside Supabase

**Production runs on the Supabase Free plan: Supabase keeps no backups of it** (no daily backups, no point-in-time recovery). This nightly copy is the only one, and it does not depend on Supabase: a nightly GitHub Actions run (`.github/workflows/db-backup.yml`) dumps the production database, encrypts the dump with **your** age public key, and keeps the encrypted file as a workflow artifact for 90 days (the longest a public repository allows).

- **What is copied:** in `pg_dump` custom format, schema and data:
  - the `public` schema: every table of the platform, **with its rights** (who may call which function and read which table);
  - the `auth` schema: the logins;
  - the `supabase_migrations` schema: the list of the migrations production had that night. A restore builds the schema from exactly these. If the list cannot be read, the night fails.
- **Not copied:** files in storage (MinIO has its own Drive backup, docs/45), Supabase Vault secrets (re-enter them after a restore: «Vault secrets a restore needs» below), the project's own settings (keys, login settings) and any other schema.
- **Safety:** the plain dump only flows through a pipe into `age`; only the encrypted file is written and uploaded. The repository is public, so anyone signed in to GitHub can download the artifact, and without your private key it is noise. The log shows the file name and its size, never the URL, the host or a row. A failing `pg_dump` shows only how many error lines it wrote.
- **Off until you switch it on:** without the secret and the variable below, every run ends green with a notice and does nothing.
- **Required once it is on:** the repository variable `BACKUP_REQUIRED` = `true` turns that green notice into a failed run, so a deleted or renamed secret fails the next night and GitHub emails you about the failed scheduled run. Unset (or anything but `true`), a missing secret stays a notice.
- **Size watch:** every run logs `pg_database_size` in MB and warns above **400 MB**. The Free plan caps the database at **500 MB** and turns it read-only past that: on the warning, clean up old data or move to a paid plan before the cap.
- **Guarded by** `tools/scripts/ci-checks/db-backup.test.mjs` and `db-backup-required.test.mjs` (run the workflow's own steps with a fake `pg_dump`, `psql` and `age`), and by the **restore check** (`tools/scripts/ci-checks/deploy/db-restore/`, ci job «e2e (single line)»): it copies the test database with the workflow's own step and runs **the commands of this page, read from this page**, for a new and for an older copy. It then compares the two databases: function rights, table rights, row level security, policies, applied migrations, and every table's rows. Change a command here and CI runs the changed command.

## Switch it on (owner, once)

1. On a trusted computer install age (`brew install age`, `apt install age`, or the release from github.com/FiloSottile/age), then:
   ```sh
   age-keygen -o ayat-backup.key
   ```
   It prints `Public key: age1…`. **Keep `ayat-backup.key` offline**: in your password manager and on paper or a USB stick in a safe place. Without it no copy can ever be read; nobody else has it.
2. GitHub → Settings → Environments → `db-backup` (it appears after the first run; or create it): Deployment branches = `develop`.
   - The DB URL: the repository secret `STAGING_DATABASE_URL` (the session-pooler URI the migrations use) is read by default; an environment secret `SUPABASE_DB_URL` on `db-backup` overrides it (Supabase → production project → Connect → **Session pooler** URI, with the database password filled in).
   - Environment variable `BACKUP_AGE_RECIPIENT`: the `age1…` public key.
   - Optional variable `BACKUP_PG_MAJOR`: the server's Postgres major version if it is not 17.
3. Actions → `db-backup` → Run workflow. It should end green with an artifact `db-backup-<run id>` holding `ayat-db-<time>.dump.age` and its `.sha256`.
4. Once that run is green: Settings → Secrets and variables → Actions → **Variables** → repository variable `BACKUP_REQUIRED` = `true`. From then on a missing secret is a failed run and an email, not a quiet notice.
5. Second copy on MinIO (set up 2026-12-18): the run also puts the same encrypted file and its `.sha256` into the MinIO bucket `db-backups` under `nightly/`, after the artifact is kept. The bucket is private and versioned and is not in the app key's policy; the run's key (`BACKUP_MINIO_ACCESS_KEY` / `BACKUP_MINIO_SECRET_KEY` secrets, `BACKUP_MINIO_URL` / `BACKUP_MINIO_REGION` variables on `db-backup`) may only add objects under `nightly/`, never read, list or delete. MinIO expires `nightly/` objects after 90 days; anything outside `nightly/` (such as a copy taken before a risky change) is kept. Without those settings the step ends green with a notice.

**Switch off:** delete the `BACKUP_REQUIRED` variable, then the `SUPABASE_DB_URL` secret (the next runs end green with a notice), or disable the workflow in the Actions tab. Rolling back the code is deleting the workflow file.

## Restore

Do this on a trusted computer, never on a shared machine, and delete the decrypted files afterwards.

**How it works:** the schema and its rights are built from the migrations, in an empty project; only the rows come from the copy. Loading the copy's own schema instead leaves rights open that production has closed: `pg_restore` adds rights to the ones a Supabase project hands out by itself, and does not take those away. The rights in the copy are used to check the result.

**You need:** Docker (only for a test), the Postgres 17 client tools (`psql`, `pg_dump`, `pg_restore`, 17.6 or newer), `age`, and a clone of this repository on the newest `develop` after `pnpm i`. Work in a new, empty folder outside the clone, in **one** terminal window, in the order below.

1. **Download** the newest artifact into the folder: Actions → `db-backup` → the run → Artifacts, or `gh run download <run id> -n db-backup-<run id>`. If GitHub's copy has expired or is unreachable, take it from MinIO on the server with the MinIO admin account: `docker exec <minio container> mc cp local/db-backups/nightly/<file> /tmp/` (both the `.dump.age` and its `.sha256`). Put `ayat-backup.key` next to it.
2. **Start** a shell of its own with `bash`, then type these lines. From here on a failing command closes that shell: read the message and do not go on with the next step. To go on after you solved it, open a new one with `bash`: the lines of this step, `TARGET_URL` as in step 4, then the step that failed. `REPO` is the folder of the clone.
   ```sh title="start"
   set -euo pipefail
   umask 077
   export REPO="${REPO:-$HOME/ayat-albayan-platform}"
   ```
3. **Check and decrypt.** The last line looks for the list of migrations: if it says that this is an older copy, read «An older copy» below before you go on.
   ```sh title="decrypt"
   sha256sum -c ayat-db-*.dump.age.sha256
   age -d -i ayat-backup.key -o ayat.dump ayat-db-*.dump.age
   pg_restore --list ayat.dump > ayat.list
   grep ' TABLE DATA supabase_migrations schema_migrations ' ayat.list || echo 'This is an older copy.'
   ```
4. **Target:** an empty database that nobody uses. Never the live project, unless the live project is lost.
   - **For real:** create a new Supabase project (same region, Postgres 17), then type `read -rs TARGET_URL && export TARGET_URL` and paste its **Session pooler** URI with the database password filled in (it is not shown and not kept in the history). Skip the commands below.
   - **For a test:** a scratch database on this computer:
     ```sh title="scratch"
     mkdir -p scratch/supabase
     cat > scratch/supabase/config.toml <<'TOML'
     project_id = "ayat-restore-test"
     [api]
     auto_expose_new_tables = false
     [db]
     port = 55322
     shadow_port = 55320
     major_version = 17
     [db.seed]
     enabled = false
     [realtime]
     enabled = false
     TOML
     pnpm --dir "$REPO" --filter @ab/db exec supabase db start --workdir "$PWD/scratch"
     export TARGET_URL='postgresql://postgres:postgres@127.0.0.1:55322/postgres?sslmode=disable'
     ```
5. **Which migrations** production had when the copy was made:
   ```sh title="release"
   pg_restore --data-only --schema=supabase_migrations --table=schema_migrations --file=- ayat.dump \
     | grep -oE '^[0-9]{14}' | sort > applied.txt
   wc -l applied.txt
   ```
6. **Schema and rights,** from exactly those migrations. The first command gives the project the starting rights production began with: the migrations count on them (they close what must be closed), and Supabase no longer gives them to new projects.
   ```sh title="schema"
   psql "$TARGET_URL" --set ON_ERROR_STOP=1 --quiet <<'SQL'
   alter default privileges for role postgres in schema public
     grant all on tables to postgres, anon, authenticated, service_role;
   alter default privileges for role postgres in schema public
     grant all on sequences to postgres, anon, authenticated, service_role;
   alter default privileges for role postgres in schema public
     grant all on functions to postgres, anon, authenticated, service_role;
   SQL
   mkdir -p release/supabase/migrations
   cp "$REPO/packages/db/supabase/config.toml" release/supabase/
   while read -r version; do
     cp "$REPO/packages/db/supabase/migrations/$version"_*.sql release/supabase/migrations/
   done < applied.txt
   pnpm --dir "$REPO" --filter @ab/db exec supabase db push --yes \
     --db-url "$TARGET_URL" --workdir "$PWD/release"
   ```
   One value is not in the migrations but was set when one of them ran in production: `lesson_outcomes_since()`, the moment from which ended lessons count even without an outcome. It decides balances and must never move, so it comes from the copy:
   ```sh title="moment"
   pg_restore --schema-only --no-owner --no-privileges --schema=public \
     --function='lesson_outcomes_since()' --file=- ayat.dump \
     | sed 's/^CREATE FUNCTION /CREATE OR REPLACE FUNCTION /' \
     | psql "$TARGET_URL" --set ON_ERROR_STOP=1 --quiet --output=/dev/null
   ```
7. **Compare** the new schema and its rights with the copy's. It must print nothing. A line with `<` is something production had and the new database lacks, `>` is the other way round. Look first at `GRANT` and `REVOKE` lines: a `>` before a `GRANT` is a right production does not give. Production was then changed by hand and no migration knows it: decide each line, run the missing statement on the target, and only then go on with step 8.
   ```sh title="compare"
   schema_of() {
     pg_restore --schema-only --no-owner --schema=public --file=- "$@" \
       | grep -vE '^(--|SET |SELECT pg_catalog\.set_config|\\(un)?restrict |$)' \
       | grep -v '^ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin ' | sort
   }
   schema_of ayat.dump > schema.copy
   pg_dump --dbname="$TARGET_URL" --format=custom --schema-only --no-owner --schema=public \
     --file=target.dump
   schema_of target.dump > schema.target
   diff schema.copy schema.target
   ```
8. **Rows** of the platform and the logins, all or nothing. The migrations put some rows into the new tables themselves (roles, settings, message templates): the tables are emptied first, and triggers and foreign keys are off while the rows load.
   ```sh title="rows"
   grep -E ' (TABLE DATA|SEQUENCE SET) (public|auth) ' ayat.list \
     | grep -v ' TABLE DATA auth schema_migrations ' > rows.list
   pg_restore --use-list=rows.list --no-owner --no-privileges --file=rows.sql ayat.dump
   psql "$TARGET_URL" --set ON_ERROR_STOP=1 --no-align --tuples-only --output=empty.sql --command \
     "select 'truncate ' || string_agg(format('%I.%I', schemaname, tablename), ', ') || ';'
      from pg_tables where schemaname = 'public'"
   psql "$TARGET_URL" --set ON_ERROR_STOP=1 --quiet --single-transaction --output=/dev/null \
     --command 'set session_replication_role = replica' --file=empty.sql --file=rows.sql
   ```
9. **Count the rows** of every table in the copy and in the new database. It must print nothing but the number of tables.
   ```sh title="counts"
   awk '/^COPY / { table = $2; n = 0; rows = 1; next }
        rows && /^\\\.$/ { if (n) print table, n; rows = 0; next }
        rows { n++ }' rows.sql | sort > counts.copy
   psql "$TARGET_URL" --set ON_ERROR_STOP=1 --no-align --tuples-only --field-separator=' ' --command \
     "select name, n from (
        select format('%I.%I', schemaname, tablename) as name, (xpath('/row/n/text()', query_to_xml(
          format('select count(*) as n from %I.%I', schemaname, tablename), false, true, '')))[1]::text as n
        from pg_tables where schemaname in ('public', 'auth')
          and (schemaname, tablename) <> ('auth', 'schema_migrations')) t
      where n <> '0'" | sort > counts.target
   diff counts.copy counts.target
   wc -l counts.target
   ```
10. **Newer migrations:** the ones that came after the copy. The project now has production's list, so only these are applied (none: «Remote database is up to date»).
    ```sh title="newer"
    pnpm --dir "$REPO" --filter @ab/db exec supabase db push --yes --db-url "$TARGET_URL"
    ```
11. **What the copy does not hold** (a real restore): enter the Vault secrets listed below, and set the new project's login settings as in `packages/db/supabase/config.toml`. The one that matters most is Authentication → Hooks → the access token hook → `public.custom_access_token_hook`: it puts the role into each login, and without it nobody has any rights.
12. **Point the platform at it:** set the new `SUPABASE_URL`, keys and database URLs in the GitHub `develop` environment and the server `.env` (docs/09 «Redeploy»), deploy with `env_only`, then check `https://api.ayatalbayan.com/ready` answers `"status":"ok"`.
13. **Delete** the whole folder: `ayat.dump`, `rows.sql` and `ayat-backup.key` are readable by anyone who finds them.

### An older copy

Copies taken before the rights and the list of migrations were added say «This is an older copy» in step 3. They are restored by the same steps, except these two.

- **Step 5:** the copy cannot say which migrations production had, so take the ones that `develop` had at the time in the file name. If you know the release that was live that night, set it first: `RELEASE=v2026.12.17-3` (GitHub → Releases).
  ```sh title="release"
  taken="$(ls ayat-db-*.dump.age | sed -E 's/^ayat-db-(.{13})(.{2})Z.*$/\1:\2Z/')"
  commit="${RELEASE:-$(git -C "$REPO" rev-list -1 --first-parent --before="$taken" HEAD)}"
  git -C "$REPO" ls-tree --name-only "$commit" packages/db/supabase/migrations/ \
    | sed -nE 's#^.*/([0-9]{14})_[^/]*\.sql$#\1#p' | sort > applied.txt
  wc -l applied.txt
  ```
- **Step 7:** the copy holds no rights, so only tables, functions, policies and triggers are compared; the rights are the migrations' own. If it prints lines, `develop` was ahead of production that night: remove the last version from `applied.txt`, and start again at step 4 with a new empty database (keep this `applied.txt` and skip step 5).
  ```sh title="compare"
  schema_of() {
    pg_restore --schema-only --no-owner --no-privileges --schema=public --file=- "$@" \
      | grep -vE '^(--|SET |SELECT pg_catalog\.set_config|\\(un)?restrict |$)' | sort
  }
  schema_of ayat.dump > schema.copy
  pg_dump --dbname="$TARGET_URL" --format=custom --schema-only --no-owner --schema=public \
    --file=target.dump
  schema_of target.dump > schema.target
  diff schema.copy schema.target
  ```

### Vault secrets a restore needs

The dump holds no Vault entry. Keep the values in your password manager (never in this repository) and enter them again in the new project; each name below is the Vault name the platform reads.

- **Integration keys** (`integration:<KEY>`, entered in «التكاملات»): `WA_ACCESS_TOKEN`, `WA_APP_SECRET`, `WA_VERIFY_TOKEN`, `WA_CHAT_ACCESS_TOKEN`, `WA_CHAT_APP_SECRET`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `EXPO_ACCESS_TOKEN`, `WEB_PUSH_VAPID_PRIVATE_KEY`, `KAPSO_API_KEY`, `KAPSO_WEBHOOK_SECRET`, `GOOGLE_CLIENT_SECRET`, `WACRM_API_KEY`, `WACRM_WEBHOOK_SECRET`, `CALLS_TURN_SECRET`, `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`, `GIPHY_API_KEY`, `EVOLUTION_API_KEY`, `MINIO_SECRET_KEY` (the allow-list `integration_secret_key_ok`, migration `20261106001500`).
- **Per WhatsApp number** (`wa_number:<number id>:<name>`, entered on each number in «التكاملات»): `access_token`, `app_secret`, `evolution_token`, `evolution_cloud_token`, `evolution_proxy_password`. The number ids come back with the dump.
- **Google sync** (`google:refresh_token`): not copied by hand; connect the academy Google account again (docs/24).
- **Stripe test build** (`stripe:api_key`, `stripe:webhook_secret`): only if the test build was in use (admin settings).

## Monthly restore test (owner, about 20 minutes)

A backup that was never restored is a hope, not a backup. CI runs the same commands on test data at every change; only this test proves the real copy and your key. Once a month:

- [ ] Actions → `db-backup`: every night of the last month is green, and the newest artifact is less than 2 days old.
- [ ] The newest run logs the database size; note it, and plan the cleanup or a paid plan if it warns (above 400 MB of the Free plan's 500 MB).
- [ ] The password manager still holds every Vault secret named under «Vault secrets a restore needs».
- [ ] «Restore» steps 1 to 10 with the newest artifact, the key from your offline copy (this also proves you still have it) and the **scratch database** of step 4. Every step ends without an error; steps 7 and 9 print no difference.
- [ ] Spot-check (`psql "$TARGET_URL"`): `select count(*) from students;` and `select max(created_at) from lessons;` look like production (the newest row is from the night of the dump).
- [ ] Stop the scratch database, then delete the whole folder with the decrypted files:
   ```sh title="stop"
   pnpm --dir "$REPO" --filter @ab/db exec supabase stop --no-backup --workdir "$PWD/scratch"
   ```
- [ ] Note the date and the result (for example in the private operations report).

If any box fails, the nightly copy is not trustworthy: fix it before anything else.
