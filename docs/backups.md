# Database copy outside Supabase

**Our database is on the Supabase Free plan. Supabase keeps no backup of it.** The copy described
here is the only one. GitHub makes it, so it does not depend on Supabase
(`.github/workflows/db-backup.yml`).

- One new copy a day, locked with **your** key. Only your file `ayat-backup.key` opens it.
- It lies at three places: GitHub, our own MinIO, and a second company (once «Second company» below
  is done).
- When something needs you, the run turns red and GitHub sends you an email. See «A red run».

## What is copied

- **The database, with its rights** (who may read a table, who may call a function). Four parts:
  `public` (all tables of the platform), `auth` (the logins), `supabase_migrations` (the list of
  database changes already made) and `wa_import` (a helper of the WhatsApp chat import that exists
  only in the live database). File: `ayat-db-<time>.dump.age`.
- **The vault**: the keys of the WhatsApp numbers, Google, Stripe and so on. A second locked file,
  `ayat-db-<time>.vault.age`. It goes only to MinIO and the second company, never to GitHub.
- Each file has a small `.sha256` file beside it. It proves that the file is whole.
- **Not copied here:** pictures, PDFs and voice notes. MinIO has its own backup (docs/45).
- Copies from before the end of December 2026 are smaller: only `public` and `auth`, without the
  rights and without a vault file.

**Safety.** The repository is public, so anybody can download the file from GitHub. Without your
key it is noise. The open data only flows through a pipe into the lock; it is never written to a
disk. The log shows file names, sizes and numbers. It never shows a secret key, a row, or the
address of the database or of the second company. The address of our own MinIO can be read there.

## When

GitHub gets six starts a day, at 01:17, 05:17, 09:17, 13:17, 17:17 and 21:17 UTC. It often starts
them hours late, and sometimes not at all. That is why there are six. **There is still only one new
copy a day.** Each start first looks at the last runs and then does one of three things:

- The newest good copy is 20 hours old or older: it makes a new one.
- A store missed the newest copy: it sends **the same file** there again.
- Otherwise: nothing. The run is green and says «nothing to do». That is normal.

After three tries in 20 hours that gave no copy, the next starts wait, because each try can cost
traffic. Meanwhile a store that missed the last copy still gets it. Once more than 30 hours have
passed without a new copy, every waiting start is red. A start that is red already at
`Install pg_dump and age` is no such try: as long as that goes on, nothing waits and no store gets
the older file either.

**Run workflow** by hand makes a new copy even when the last one is fresh. Each copy costs 50 to
80 MB of the 5 GB of traffic that the Free plan gives us a month, and above 5 GB the platform can
stop. So press it only when you need it. **Re-run jobs** on a red run is not needed: the next start
repairs what it can. Only planned starts and starts by hand of our own repository count, never the
run of a pull request.

## Where

| Place                                         | What lies there    | How long        | What the run may do there                    |
| --------------------------------------------- | ------------------ | --------------- | -------------------------------------------- |
| GitHub, file `db-backup-<run id>` of the run  | the database       | 90 days         | add, and fetch it for a store that missed it |
| MinIO, bucket `db-backups`, folder `nightly/` | database and vault | 90 days         | only add                                     |
| Second company, folder `nightly/`             | database and vault | 90 days, locked | only add                                     |

«Only add» means: whoever steals that key cannot read or list a copy. In MinIO the key cannot delete
one either; at the second company it is the lock that prevents this, not the key. The bucket in
MinIO is private and keeps older versions, and the platform's own key cannot reach it. Files there
outside `nightly/` (a copy taken before a risky change) are never deleted.

## A red run

Open the run (Actions → `db-backup`) and read the red line. When one store is red, the others still
got their file.

| The line says                                                                        | What to do                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `the copy is required … but a setting is missing`                                    | A secret or variable was deleted. Put it back («Switch it on»).                                                                                                                                                                                                                 |
| `GitHub did not give the last runs …`, `the list of the last runs cannot be right …` | Nothing. The next start tries again. Every start for a day: ask for help. A start by hand reads the same list and stops too.                                                                                                                                                    |
| `pg_dump or age failed …`, `pg_dump wrote nothing`                                   | Once: nothing. Twice in a row: is the Supabase project running? Was its password changed? Then renew the address in the secret.                                                                                                                                                 |
| `the vault's entries are in no copy …`                                               | The database itself is safe. If it comes again the next day, look in «التكاملات» whether the keys are still there.                                                                                                                                                               |
| `copy of … failed: no answer`                                                        | The store is down. It can also mean that a program is missing on GitHub's machine. The next start sends the file again. Red for more than a day: check the server or the account.                                                                                               |
| `copy of … failed: AccessDenied` (or another code)                                   | The store refuses the file. Is the key still there, and is the name of the bucket right? If in doubt make a new key and put it into the secrets.                                                                                                                                |
| `no copy to …, settings are missing: …`                                              | That store has an address, but the settings named at the end are empty. Add them: «Second company», or step 3 of «Switch it on» for MinIO.                                                                                                                                      |
| `no copy to …: … must begin with https://`                                           | The address in the setting named there is typed wrong. Copy it again.                                                                                                                                                                                                           |
| `the last copy cannot be sent on …`                                                  | Start the workflow by hand once. It makes a new copy.                                                                                                                                                                                                                           |
| `no store has the new copy …`                                                        | Repair the red steps of the job `dump` first. A later start makes a new copy.                                                                                                                                                                                                   |
| `more than 30 hours passed without a copy …`                                         | When nothing else is red, the gap is closed now. Look at the runs of the last two days: which one failed, or was there none? Normal for the very first copy: there was none before it.                                                                                          |
| `more than 30 hours passed without a new copy, and the last tries …`                 | There is no fresh copy. Open the last red or cancelled runs and repair the step that failed (the rows above). Then start the workflow by hand.                                                                                                                                  |
| `this run was started again with its old plan …`                                     | Nothing was done. Wait for the next start.                                                                                                                                                                                                                                      |
| `the databases of the account hold … MB, above 300 MB …`                             | At 500 MB Supabase takes no new rows. Clean up old data or move to a paid plan.                                                                                                                                                                                                 |
| `the database grew by … MB …`                                                        | More than 3 MB a day. Something writes too much: find the table that grows.                                                                                                                                                                                                     |
| `the size of the account's other databases is not known …`                           | Type it in: «The size of the database». This line alone does not turn the run red.                                                                                                                                                                                              |
| Any other red line, or a red step without one                                        | For example `Install pg_dump and age`, or a step that ran out of time. Once: nothing, the next start tries again. When only `Keep the encrypted copy` is red, the private stores have the copy, and the next new one goes to GitHub again. Every start for a day: ask for help. |

A yellow line (the size was not read, the watcher did not answer) needs nothing. Look into it only
when it comes every day.

## The size of the database

The last job of each new copy is named after the size, for example `database size: 204 MB`. It
turns red above **300 MB**, or when the database grows more than **3 MB a day** over a week.

Other databases in the same Supabase account count too, and we cannot see them. Open Supabase →
your organization → **Usage** and add up the size of the other projects in **MB** (0.13 GB is
130 MB). Type only that whole number, without «MB», into the variable `DB_OTHER_PROJECTS_MB` of the
environment `db-backup`. Type `0` when the live database is alone in its account.

## Switch it on (owner, once)

1. On a trusted computer install age (`brew install age`, `apt install age`), then run
   `age-keygen -o ayat-backup.key`. It prints `Public key: age1…`. **Keep `ayat-backup.key`
   offline**: in your password manager, and on paper or a USB stick. Without it no copy can ever be
   opened, and nobody else has it.
2. GitHub → Settings → Environments → `db-backup`, Deployment branches = `develop`:
   - Variable `BACKUP_AGE_RECIPIENT`: the public key `age1…`.
   - The address of the database: the repository secret `STAGING_DATABASE_URL` is used by itself. A
     secret `SUPABASE_DB_URL` here wins over it (Supabase → Connect → **Session pooler**, with the
     password filled in).
   - Variable `BACKUP_PG_MAJOR`: only if the server does not run Postgres 17.
3. MinIO: variables `BACKUP_MINIO_URL` and `BACKUP_MINIO_REGION`, secrets `BACKUP_MINIO_ACCESS_KEY`
   and `BACKUP_MINIO_SECRET_KEY`. The key may only add files under `nightly/` of `db-backups`.
4. Actions → `db-backup` → Run workflow. This first run ends red with the line `more than 30 hours
   passed without a copy`, because there was none before. When no step of the job `dump` is red and
   the run holds its file `db-backup-<run id>`, set the repository **variable** `BACKUP_REQUIRED` =
   `true`. From then on a missing setting is a red run, not a quiet notice.

**Switch it off:** delete the variables `BACKUP_REQUIRED` and `BACKUP_AGE_RECIPIENT`, or disable the
workflow in the Actions tab.

### Second company

A copy at a company that has nothing to do with GitHub, Supabase or our server. Any store that
speaks S3 and can lock files will do. Set it up there in this order:

1. A **private** bucket. Bucket names are world-wide there, so choose one without our name in it.
2. **The lock, before the first file arrives:** every new file is locked for **90 days**, in the
   strict mode (often called «compliance»). This is what protects the copies: until the 90 days are
   over nobody can delete or change them, not even with the key or your password.
3. The deletion, a separate setting: files under `nightly/` are deleted after 90 days. Without it
   they stay for ever and fill the store.
4. A key that may **only add files**, only to this bucket, only under `nightly/`.

Then add these four in the environment `db-backup`. All are **secrets**: a variable can be read by
everybody in the public log.

| Secret                     | What                                                                        |
| -------------------------- | --------------------------------------------------------------------------- |
| `BACKUP_SECOND_URL`        | The S3 address the company shows for the bucket, with or without `https://` |
| `BACKUP_SECOND_BUCKET`     | The name of the bucket                                                      |
| `BACKUP_SECOND_ACCESS_KEY` | The id of the key                                                           |
| `BACKUP_SECOND_SECRET_KEY` | The secret part of the key                                                  |

Until the address is there, the step is skipped and a notice says so. With the address but without
one of the other three, the run is red. The next **new** copy goes there; older ones are not sent
afterwards.

The run cannot read that store, so no program of ours can check what lies there. **You** check it
once a month: «Monthly restore test».

### Watcher

If GitHub starts nothing at all, nothing can turn red. (GitHub also stops all planned starts when
nothing changes in the repository for 60 days.) For that you need a service outside GitHub that
expects a call and emails you when none comes.

Make **one** check there: period **24 hours**, grace time **6 hours**. So you get an email after 30
hours without a call. Put the address it gives you into the secret `BACKUP_WATCH_URL` of the
environment `db-backup`. The address is a secret: whoever knows it can call it and hide a gap.

After the next new copy open the check once: **it must show a call.** Before its first call it never
warns, so an address with a typing error would stay silent for ever.

Only a **new** copy that is safe in at least one place makes the call. A start with nothing to do,
or one that only sends an older file again, does not call.

## Restore

**These steps by hand have never been played through to the end. A tested way back, with scripts,
follows in the next step.** Until then ask for help, and never restore over a live project that
still works. Use a trusted computer, and delete the opened files afterwards.

1. **Get the files.** The database: `gh run download <run id> -n db-backup-<run id>`. **Take only
   a run of our own:** `gh run list --workflow db-backup.yml --branch develop --event schedule`
   (or `--event workflow_dispatch`), never the run of a pull request. The public key stands in the
   log, so a stranger can lock a file with it that your key opens like a real one. The vault
   file, and the database if GitHub cannot be reached: from `nightly/` at the second company (sign
   in to the account; the key of the run cannot read), or from MinIO on the server:
   `docker exec <minio container> mc cp local/db-backups/nightly/<file> /tmp/`. Take the files of
   one time, each with its `.sha256`.
2. **Check and open.**
   ```sh
   sha256sum -c ayat-db-*.sha256
   age -d -i ayat-backup.key -o ayat.dump ayat-db-*.dump.age
   pg_restore --list ayat.dump | grep 'TABLE DATA public'    # the tables in it
   ```
3. **Target:** a new, empty Supabase project in the same region. Take its Session pooler address as
   `TARGET_URL`. Under Database → Extensions switch on `pg_trgm` in the schema `extensions`.
4. **Logins first**, because the other tables point to them. The links are not checked meanwhile,
   and Supabase allows that only as a statement of the same connection:
   ```sh
   pg_restore --list ayat.dump | grep -v 'TABLE DATA auth schema_migrations' > ayat.list
   pg_restore --data-only --no-owner --schema=auth --use-list=ayat.list -f auth.sql ayat.dump
   psql "$TARGET_URL" --single-transaction -v ON_ERROR_STOP=1 \
     -c 'set session_replication_role = replica' -f auth.sql
   ```
5. **Then the platform, with its rights.** Never add `--no-privileges`: closed functions would stand
   open, and nobody could sign in. `pg_restore` does not make the last two schemas by itself:
   ```sh
   psql "$TARGET_URL" -c 'create schema if not exists supabase_migrations'
   psql "$TARGET_URL" -c 'create schema if not exists wa_import'
   pg_restore --no-owner --schema=public --schema=supabase_migrations --schema=wa_import \
     --dbname="$TARGET_URL" ayat.dump
   ```
6. **Switch sending off before the platform starts**, or families get old messages a second time:
   ```sh
   psql "$TARGET_URL" \
     -c "update public.settings set value = 'false' where key = 'messaging_enabled'"
   ```
7. **The vault.** `age -d -i ayat-backup.key ayat-db-*.vault.age` shows a list: id, name,
   description and secret of each entry. Enter each one in the SQL editor of the new project:
   `select vault.create_secret('<secret>', '<name>', '<description>');` (type a `'` inside a secret
   twice).
8. **Newer changes:** push the migrations (`db-migrate`, docs/09). The list in the copy says which
   ones are already there.
9. **Point the platform at it:** the new address and keys in the GitHub environments and the server
   `.env` (docs/09 «Redeploy»). Then a **full** deploy and a phone update, not `env_only`: web and
   phones carry the address inside. Check that `/ready` of the api answers `"status":"ok"`.
10. Sign in once, look at a few students, then switch «إرسال الرسائل» on again. Delete `ayat.dump`,
    `auth.sql` and every other opened file.

**Not in any copy:** the sign-in settings of the Supabase project (sign-up off, the token hook, the
return addresses), the list of tables with live updates, and its storage buckets with their rules.

### Vault secrets a restore needs

The vault file holds them all. Until you have opened one with your key, also keep them in your
password manager, never in this repository:

- **Keys of the services** (`integration:<KEY>`, entered in «التكاملات»): `WA_ACCESS_TOKEN`,
  `WA_APP_SECRET`, `WA_VERIFY_TOKEN`, `WA_CHAT_ACCESS_TOKEN`, `WA_CHAT_APP_SECRET`,
  `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `EXPO_ACCESS_TOKEN`, `WEB_PUSH_VAPID_PRIVATE_KEY`,
  `KAPSO_API_KEY`, `KAPSO_WEBHOOK_SECRET`, `GOOGLE_CLIENT_SECRET`, `WACRM_API_KEY`,
  `WACRM_WEBHOOK_SECRET`, `CALLS_TURN_SECRET`, `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`,
  `GIPHY_API_KEY`, `EVOLUTION_API_KEY`, `MINIO_SECRET_KEY`.
- **For each WhatsApp number** (`wa_number:<id>:<name>`): `access_token`, `app_secret`,
  `evolution_token`, `evolution_cloud_token`, `evolution_proxy_password`.
- **For each Meta app** (`wa_meta_app:<id>:<name>`): `app_secret`, `verify_token`, `access_token`.
- **Google** (`google:refresh_token`): do not copy it by hand. If it is lost, connect the academy's
  Google account again (docs/24).

The ids of the numbers and apps come back with the database, so restore the database first.

**In no copy at all:** what stands only in the server's `.env`, such as `FEEDBACK_TOKEN_SECRET`,
`LOGIN_CODE_PEPPER`, `RECORDING_S3_*` and `MINIO_EGRESS_*` (docs/09, row «Stays in env»). Keep these
in the password manager too.

## Monthly restore test (owner, about 20 minutes)

A copy that was never opened is a hope, not a backup. Once a month:

- [ ] Actions → `db-backup`: the newest file `db-backup-<run id>` is less than 30 hours old. Look
      only at runs named «Scheduled» or «Manually run», never at the run of a pull request.
- [ ] Note the size in the name of the last job. Above 300 MB the run is red.
- [ ] Supabase → Usage: is the number in `DB_OTHER_PROJECTS_MB` still right?
- [ ] MinIO holds a file of the last two days, with its vault file.
- [ ] Second company: sign in, download one new file and its `.sha256`, and run `sha256sum -c` on
      it. No program of ours can read that store, so this is its only check.
- [ ] Steps 1 and 2 of «Restore» work with the key from your offline copy. This also proves that you
      still have the key. The list names the tables (students, lessons, payments, messages …).
- [ ] The vault file opens and is not empty (step 7; only look, do not enter anything).
- [ ] The password manager still holds the keys named under «Vault secrets a restore needs».
- [ ] Restore into a scratch Postgres 17:
      `docker run --rm -d -e POSTGRES_PASSWORD=x -p 55432:5432 postgres:17`, then step 5 with
      `TARGET_URL=postgresql://postgres:x@localhost:55432/postgres`. Lines about missing Supabase
      roles, logins and extensions are expected there.
- [ ] `select count(*) from students;` and `select max(created_at) from lessons;` look like today's
      platform. Then stop the scratch database, delete every opened file, and note date and result.

If one box fails, the copy cannot be trusted. Repair it before anything else.

## For developers

The scripts and their tests: `tools/scripts/storage/database/backup/`. `plan/` decides what a start
does; the `.sh` files are the steps; `tests/workflow*.test.ts` holds the wiring: which step has
which secret, and what still runs when a store is down. The plan finds the steps by name in older
runs: a step that gets a new name loses its past.
