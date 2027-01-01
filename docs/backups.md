# Database copy outside Supabase

**Our database is on the Supabase Free plan. Supabase keeps no backup of it.** The copy described
here is the only one. GitHub makes it, so it does not depend on Supabase
(`.github/workflows/db-backup.yml`).

- One new copy a day, locked with **your** key. Only your file `ayat-backup.key` opens it.
- It lies at three places: GitHub, our own MinIO, and a second company (once «Second company» below
  is done).
- Once a week GitHub brings the newest copy back on a computer of its own and compares it with the
  file. See «The restore test every week».
- When something needs you, the run turns red and GitHub sends you an email. See «A red run».
- The day you need a copy: «Restore», step by step.

## What is copied

- **The database, with its rights** (who may read a table, who may call a function). Four parts:
  `public` (all tables of the platform), `auth` (the logins), `supabase_migrations` (the list of
  database changes already made) and `wa_import` (a helper of the WhatsApp chat import that exists
  only in the live database). File: `ayat-db-<time>.dump.age`.
- **The vault**: the keys of the WhatsApp numbers, Google, Stripe and so on. A second locked file,
  `ayat-db-<time>.vault.age`. It goes only to MinIO and the second company, never to GitHub.
- Each file has a small `.sha256` file beside it. It proves that the file is whole.
- **Not copied here:** pictures, PDFs and voice notes. Nearly all of them are in MinIO, which has
  its own backup (docs/45). A few can still lie only in the storage of the Supabase project: files
  that were too large to move, or that an old app sent. **No copy holds these.** «Restore» counts
  them in step 13, before anybody deletes the project.
- Copies from before the end of December 2026 are smaller: only `public` and `auth`, without the
  rights and without a vault file. The scripts of «Restore» refuse them.
- Copies made before the key was changed in December 2026 are locked with the key of November 2026.
  They need that old file and stay closed without it.

**Safety.** The repository is public, so anybody can download the file from GitHub. Without your
key it is noise. The lock is the newest kind of the program age, which is made to stay shut also for
the computers of later years. Your public key stands in the repository, in the file
`tools/scripts/storage/database/owner-keys.txt`. It can lock a copy, but never open one.

When the copy is made, the open data only flows through a pipe into the lock; it is never written to
a disk. The log shows file names, sizes and numbers. It never shows a secret key, a row, or the
address of the database or of the second company. The address of our own MinIO can be read there. On
the day of the weekly test the database file gets one more lock. Its key lives for that one run
only.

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
| `the copy is required … but a setting is missing`                                    | The secret with the address of the database was deleted, or `owner-keys.txt` holds no public key. Put it back («Switch it on»).                                                                                                                                                 |
| `line … of … is a SECRET key …`                                                      | The secret half stands in `owner-keys.txt`, so in the public repository. It is burnt, also after you remove the line. Make a new pair at once («The key is lost», step 2) and delete the files `db-backup-<run id>` that this key opens: anybody can open them now.             |
| `line … of … is no public key of the new kind …`                                     | Somebody changed `owner-keys.txt`, and the line is broken or was made with an old age. Nothing is copied until it is right. «Switch it on», step 1, shows how to copy the line.                                                                                                 |
| `the age that came is not the pinned one …`                                          | The program that locks the copy is not the file we expect, so it was not started. Ask for help the same day.                                                                                                                                                                    |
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

A yellow line needs nothing: the size was not read, the watcher did not answer, or one of these two
about the weekly test. Look into it only when it comes again the next day.

- `the copy of this night opens with the owner's key only …`: the copy is good. But the lock of the
  test did not arrive in time, so the job `restore` will be red. The next day's copy is tested.
- `the restore test of this night gets no names of the saved keys …`: the copy is good, and so is
  the vault file. The job `restore` cannot finish its check of the keys and will be red.

### When the job `restore` is red

Once a week a second job, `restore`, brings a copy back and compares it («The restore test every
week»). **The copy itself comes from the job `dump`.** So a red `restore` does not mean that there
is no copy. It means that this copy is not proven. The next day's copy is tested again by itself,
until one is green.

The copy of the last green test is still there: every copy stays for 90 days.

| The line says                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | What to do                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `the restored database is not the copy: …`                                                                                                                                                                                                                                                                                                                                                                                                                                                    | The most serious line. Something of the platform would not come back as it was. The lines below it name the kind and the table, never a row. Ask for help the same day. Only one case is harmless: every line below it ends in `other columns` and speaks of the schema `auth`. Then do what the row about the sign-in tables says. |
| `nothing was compared of: …`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | The comparison did not see a part of the database. Treat it like the row above.                                                                                                                                                                                                                                                     |
| `this copy has no list of migrations`, `this copy has no logins …`, `this copy has no rights …`, `the copy has no rows …`                                                                                                                                                                                                                                                                                                                                                                     | A whole part is missing in the copy. Ask for help the same day. The copy of the last green test is still good.                                                                                                                                                                                                                      |
| `the copy knows … migrations that this checkout does not have`                                                                                                                                                                                                                                                                                                                                                                                                                                | The live database has a change whose file is not in `develop`. Without that file the scripts cannot bring any new copy back. Find the file and merge it.                                                                                                                                                                            |
| `the sign-in tables are older than the copy …`                                                                                                                                                                                                                                                                                                                                                                                                                                                | Supabase has renewed the sign-in part of the live project. A developer sets `AUTH_VERSION` in `restore/start.sh` to the version that the live project shows.                                                                                                                                                                        |
| `nothing was loaded: …`                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | A row of the copy does not fit the tables that our migrations make. The line names the table. Ask for help.                                                                                                                                                                                                                         |
| `missing: … (…)`, `… keys that the restored rows need are missing …`                                                                                                                                                                                                                                                                                                                                                                                                                          | The platform uses these keys, but the copy of the vault does not hold them. Look in «التكاملات» and at the WhatsApp numbers whether they are still there, and enter them again.                                                                                                                                                      |
| `the job «dump» has ended without a file …`, `no file … after … seconds`                                                                                                                                                                                                                                                                                                                                                                                                                      | Nothing came to test. Is the job `dump` red, or does it have a yellow line about the test? Then that is the reason. When the line ends with `the names of the saved keys are missing …`, only the names did not come: the rows were compared before that, and they are right.                                                       |
| `the file … is from an earlier attempt …`                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Somebody pressed «Re-run» on the red job. That cannot work: the key of the first try is gone. «Re-run all jobs» does not help either: a planned run makes no second copy that day, turns green and has tested nothing. Wait for the next day, whose copy is tested, or start a new test («Start one by hand» below).                |
| `another file begins with … nobody knows which is right`                                                                                                                                                                                                                                                                                                                                                                                                                                      | A file lies beside the one that the test waits for, and no job of ours makes it. Ask for help the same day, before anybody uses this copy.                                                                                                                                                                                          |
| `there must be exactly one list of the names …`, `this key does not open the names …`, `the list of the names of the saved keys is empty`, `there is no list of the names …`                                                                                                                                                                                                                                                                                                                  | The names of the saved keys did not arrive whole. Once: nothing. Two days in a row: ask for help.                                                                                                                                                                                                                                   |
| `… .sql did not run through …`, `after sending-off.sql …`, `after sending-on-switches.sql …`, `after sending-held-go.sql …`, `after the sending came back …`, `something could still go out …`, `a switch is still on …`, `a worker could still start …`, `no worker can start …`, `sending-off.sql does not remember …`, `the answer of sending-check.sql …`                                                                                                                                 | The copy is good. But the files that keep the platform silent after a loss no longer fit the platform. Repair them before anybody restores: families would get old messages again.                                                                                                                                                  |
| `this key does not open the copy …`                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Look at the job `dump`: with the yellow line `the copy of this night opens with the owner's key only …` this is only the late lock. Without that line: ask for help.                                                                                                                                                                |
| `the checksum of the copy does not fit …`, `the copy came without its checksum`, `there must be exactly one copy to open …`, `the opened copy cannot be read …`                                                                                                                                                                                                                                                                                                                               | The file on GitHub is damaged or not whole. Start the workflow by hand once. Red again: ask for help.                                                                                                                                                                                                                               |
| `the opened copy was not removed …`, `the local database with the restored rows is still there …`                                                                                                                                                                                                                                                                                                                                                                                             | GitHub throws the whole computer away after the job, so nothing stays. Every time: ask for help.                                                                                                                                                                                                                                    |
| `the local database …`, `the copy does not tell …`, `the database to fill …`, `no key for this run …`, `the file … has an odd name`                                                                                                                                                                                                                                                                                                                                                           | GitHub's computer or its network. Once: nothing.                                                                                                                                                                                                                                                                                    |
| `zod could not be installed`, `the Supabase program could not be fetched`, `age could not be fetched`                                                                                                                                                                                                                                                                                                                                                                                         | The package server did not answer. Once: nothing.                                                                                                                                                                                                                                                                                   |
| `the Supabase program that came is not the one of pnpm-lock.yaml`, `pnpm-lock.yaml names no Supabase program …`, `the age that came is not the pinned one …`                                                                                                                                                                                                                                                                                                                                  | The file that came is not the one we expect, so it was not started. Ask for help the same day.                                                                                                                                                                                                                                      |
| `the rows of … cannot be read`, `the tables of … cannot be read`, `the list of migrations in …`, `the links cannot be counted …`, `what stands outside …`, `the schema wa_import cannot be read …`, `the rights of the schema wa_import …`, `the restored database does not tell its roles …`, `the moment from which …`, `the restored rows cannot be asked …`, `… lines of the answer about the keys cannot be read`, `the text …`, `there is no table in this text`, `unexpected fault: …` | A part of the test did not get its answer, or did not understand it. Once: nothing. Two days in a row: ask for help.                                                                                                                                                                                                                |
| Any other red line, or a red step without one                                                                                                                                                                                                                                                                                                                                                                                                                                                 | For example an install that failed, or a step that ran out of its time. Once: nothing. Two days in a row: ask for help.                                                                                                                                                                                                             |

A yellow line of this job does not stop the test:

- `the sign-in tables here are … steps newer than the copy …`: nothing to do as long as the
  comparison is green.
- `… keys are not in the copy of the Vault …`: these keys stand perhaps only in the server's `.env`,
  and that file is in no copy. Look whether your password manager holds them («Vault secrets a
  restore needs»).
- `… rights to read belong to … roles that somebody made by hand …`: nothing to do. The live
  database has a role that only reads, and that a person made. No copy brings a role back: step 10
  of «Restore».
- `other computers near this one may reach the local database …`: nothing to do at GitHub.
- `this copy has no schema wa_import …`: the helper of the chat import is no longer in the live
  database. Did nobody remove it on purpose? Then ask for help.

## The size of the database

The last job of each new copy is named after the size, for example `database size: 204 MB`. It
turns red above **300 MB**, or when the database grows more than **3 MB a day** over a week.

Other databases in the same Supabase account count too, and we cannot see them. Open Supabase →
your organization → **Usage** and add up the size of the other projects in **MB** (0.13 GB is
130 MB). Type only that whole number, without «MB», into the variable `DB_OTHER_PROJECTS_MB` of the
environment `db-backup`. Type `0` when the live database is alone in its account.

## The restore test every week

A copy that nobody ever opened is a hope, not a backup. So GitHub opens one every week, brings it
back on a computer of its own, and compares it with the file.

**When.** The first new copy after Sunday 00:00 UTC is tested. The test is the job `restore` of the
run that makes this copy. When it is red, the copy of the next day is tested, and so on until one is
green. Then there is no test before the next Sunday. The log of the job `plan` says `test=true` when
the run tests its copy.

**What it does.**

1. It makes a lock for this one run. The job `dump` locks the copy for **two** keys then: yours and
   this one. If the lock comes too late, the copy is locked for you alone, and only the test is red.
2. It fetches the very file that was just stored on GitHub, and opens it.
3. It starts an empty database and gives it the tables that our migrations made for this copy.
4. It loads every row and every login.
5. It compares: each row, each counter, the links between the tables, who may read and do what, and
   whether every rule on stored files is there. One difference is red. This is the step
   `Compare the restored copy`.
6. It asks whether the vault holds every key that these rows need. It gets only the **names** of the
   keys. The vault file is locked for you alone, also on this day.
7. It switches the sending off and on again, with the files that you use after a loss.
8. It removes everything, also after a red step.

The copy counts as tested when `Compare the restored copy` is green and the whole job is green too.
When the comparison is green and a later step is red (names, keys, sending), the rows are right, but
the next day's copy is tested once more.

**Where the rows are meanwhile.** For some minutes they lie open on a computer that GitHub rents to
this job alone. Nowhere else. The job has no address and no secret key of the platform, so it cannot
reach the live database, and it starts neither the api nor the worker, so nothing can be sent. At
the end the rows and the key of this run are removed. Then GitHub throws the computer away. From npm
only two things come to this computer: the program that starts the database, and one small package.
The program age comes from its makers, and only the very file that we know is started.

**What the log shows.** How many tables and rows were compared, and how many differences there are.
For a difference: its kind and the name of the table, if that name stands in our public migrations.
Never a row, a person, or the value of a key.

**Start one by hand.** Actions → `db-backup` → **Run workflow** → branch `develop` → tick «Restore
the new copy and compare it, also when that was done this week already» → **Run workflow**. Do it
after a change of these scripts or of the rights in the database. It makes one more copy, so it
costs the traffic of one («When»).

When the copy is switched off, the run is green with a notice and has tested nothing.

**What it cannot prove:** that **you** still have your key, that the files at the second company and
in MinIO are whole, and the steps at Supabase itself. The first two are yours: «Every month». The
last stands in «Restore», steps 5 to 14.

## Switch it on (owner, once)

1. **Make your key**, on your own Windows computer. Open PowerShell and install the program age:

   ```powershell
   winget install --id FiloSottile.age
   ```

   Close that window and open a **new** PowerShell window. Only a new one finds the program. Make a
   folder for the key and go into it:

   ```powershell
   mkdir "$HOME/ayat-backup"
   cd "$HOME/ayat-backup"
   ```

   Good: the line where you type now begins with `PS` and ends in `ayat-backup>`. Is something red?
   Then stop, and do not make the key. `already exists` means that you made this folder before: go to
   «The key is lost», step 2.

   Now make the key:

   ```powershell
   age-keygen -o ayat-backup.key
   ```

   Good: `Public key: age1pq1…` and very many more letters. Before it stands a warning about a
   `world-readable file`. On Windows it always comes and means nothing here.

   - `file exists`: stop. An older key is there, and no new one was made. Go to «The key is lost»,
     step 2.
   - No `pq1` after `age1`: the program is too old. Run these two lines, then make the key again:

     ```powershell
     winget upgrade --id FiloSottile.age
     rm ayat-backup.key
     ```

   Now copy the **public** half, and only that:

   ```powershell
   age-keygen -y ayat-backup.key | clip
   ```

   - Paste it to the developer. It is one line of 1959 characters, and everybody may see it. It goes
     into the file `tools/scripts/storage/database/owner-keys.txt` by a pull request, one key a line.
     You read and merge that one yourself. With a second key there, a second person can open every
     new copy too. The log of each copy says how many keys of the file open it.
   - **The file `ayat-backup.key` stays with you.** Never send it, never paste the line in it that
     begins with `AGE-SECRET-KEY`. Not to a developer, not in a chat, not on GitHub.
   - **Keep the file in two places, one of them off this computer**: a USB stick, or paper. Without
     it no copy can ever be opened, and nobody else has it.
     - Stick: `explorer .` opens the folder. Copy the file from there to the stick.
     - Paper: `notepad ayat-backup.key` shows the file. Write down only its last line, by hand. It
       begins with `AGE-SECRET-KEY-PQ-1` and has 77 characters. Do not copy it with the mouse. Then
       close the window.

2. GitHub → Settings → Environments → `db-backup`, Deployment branches = `develop`:
   - The address of the database: the repository secret `STAGING_DATABASE_URL` is used by itself. A
     secret `SUPABASE_DB_URL` here wins over it (Supabase → Connect → **Session pooler**, with the
     password filled in).
   - Variable `BACKUP_PG_MAJOR`: only if the server does not run Postgres 17. The weekly test always
     uses the programs of version 17. So for another version a developer must change the job
     `restore` too.
3. MinIO: variables `BACKUP_MINIO_URL` and `BACKUP_MINIO_REGION`, secrets `BACKUP_MINIO_ACCESS_KEY`
   and `BACKUP_MINIO_SECRET_KEY`. The key may only add files under `nightly/` of `db-backups`.
4. Actions → `db-backup` → Run workflow. This first run ends red with the line `more than 30 hours
   passed without a copy`, because there was none before. When no step of the job `dump` is red and
   the run holds its file `db-backup-<run id>`, set the repository **variable** `BACKUP_REQUIRED` =
   `true`. From then on a missing setting is a red run, not a quiet notice.

**Switch it off:** Actions → `db-backup` → **Disable workflow**. Leave your key in its file. When you
have a watcher, pause its check too, or it writes to you after 30 hours.

### The key is lost

**What is lost:** every copy that was locked with this key, at all three places. Nobody can open
them any more, not we and not the makers of the program.

**What is not lost:** the live database. The platform runs on, and nobody notices anything. But until
the next new copy there is **no** backup. So do this today:

1. Look once more at both places where the file or the paper should be.
2. Make a new pair. When the old file is still in its folder, the program makes no new one, and you
   would hand out the old key again. So give the old file another name first, in PowerShell:

   ```powershell
   cd "$HOME/ayat-backup"
   ren ayat-backup.key ayat-backup-old.key
   ```

   - `cd` is red: this computer has no such folder. Do «Switch it on», step 1, from its beginning.
   - Only `ren` is red: when no `ayat-backup.key` is there, go on. When there is one, the name
     `ayat-backup-old.key` is taken: use another one.
   - Keep the old file. It still opens the old copies. On the USB stick give it the new name too.

   Then do «Switch it on», step 1, from «Now make the key». In `owner-keys.txt` the new public line
   takes the place of the old one, by a pull request. It must show one line out and one line in. When
   it shows no change, you copied the old key again.

3. When that is merged: Actions → `db-backup` → Run workflow, with the box for the restore test
   ticked. This makes the first copy for the new key.
4. Open that copy once with the new file: «Every month», second box. No second company yet? Then
   take the database from GitHub: «Restore», step 3, with `--event workflow_dispatch` in place of
   `--event schedule`, because you started this copy by hand. There is one `OK` then, and you leave
   out the line with `names.sh`.

Leave the old copies where they are. They are deleted by themselves after 90 days, and they open
again if the old file turns up.

**Did somebody else see the secret line?** Then do steps 2 to 4 as well, and delete the old files
`db-backup-<run id>` on GitHub (Actions → the run → Artifacts). Whoever has the line can open them.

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
once a month: «Every month».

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

For the day when the database is gone, or when many of its rows are destroyed. **There is no
hurry.** Every copy stays for 90 days. Steps 2 to 4 touch nothing that is live, and before step 14
no WhatsApp message goes out to anybody.

- **First look:** Supabase → the project. Does it say «paused»? Then start it again there. Nothing
  is lost, and you need none of this.
- **Only some rows are gone, and the platform still runs?** Do steps 2 to 4 only. Then the old rows
  stand in a database on your computer. Let a developer take from there what is missing, and end
  with the cleaning of step 15.
- **Everything is gone, or very much?** Do all steps, in this order.

Four rules:

1. The copy goes into a **new, empty** project. Never over one that still works.
2. Stop at the first line that is red or that does not look like «Good» here. When `load.sh` or a
   file that ends in `.sql` is red, it has changed nothing. «When the job `restore` is red» above
   explains the red lines.
3. Stay in **one** terminal window from step 2 to the end. The commands read what you set there.
4. The opened copy holds the data of families. Use a computer that nobody else uses: from step 4 to
   step 15 a database with all rows runs on it, and its password is known to everybody. It answers
   to this computer only. If `start.sh` says otherwise in a yellow line, stay in a network that you
   trust.

What you get back is the platform at the time in the name of the file (UTC). What happened later is
not in it: step 13.

GitHub plays step 4 every week with a real copy. No machine tries the steps at Supabase itself (5 to
14). So read each of them to the end before you press Enter.

### 1. Stop the old platform

If the server still runs, nothing old may send or write any more. In the folder of the platform on
the server:

```sh
docker compose stop ayat-worker ayat-api-a ayat-api-b ayat-api-c ayat-api-d ayat-redis
docker compose stop ayat-taker   # the second process for heavy work, if it was switched on
```

Leave the rest running: MinIO holds the pictures and maybe your copy.

From now on nothing may be merged into `develop`, because each merge starts the platform again. Some
changes merge themselves, so switch off the workflow `lane-automerge` too: Actions →
`lane-automerge` → **Disable workflow**. The nightly copy may turn red meanwhile. That is right.

### 2. Prepare a computer

A computer of your own with **Ubuntu 24.04** (on Windows: inside WSL). It needs git, Docker
(started), the GitHub program `gh` (signed in with `gh auth login`), Node in the version of
`.nvmrc`, and pnpm. Fetch this repository fresh, branch `develop`, and go into its folder. Then:

```sh
export R="$PWD/tools/scripts/storage/database/restore"
bash "$R/../tools.sh"                             # the programs of PostgreSQL 17, age 1.4.0 and jq
bash "$R/install.sh"                              # what the scripts need. Ends with a number

export PATH="/usr/lib/postgresql/17/bin:$PATH"
export WORK="$HOME/restore-work"                  # new. Holds the opened copy, removed at the end
export COPY="$HOME/restore-copy"                  # new. Holds the locked files
export KEY="$HOME/ayat-backup.key"                # your key file. Never inside WORK
mkdir "$COPY"
```

- Take the age that `tools.sh` brings. The one of `apt install age` is too old for your key.
- **Your key file** must stand at `$KEY`. From Windows into WSL:
  `cp /mnt/c/Users/<your name>/ayat-backup/ayat-backup.key "$KEY"`. From paper: a text file with only
  the secret line in it is enough, in capital letters as on the paper.

### 3. Get the files

Four files of **one** time: `ayat-db-<time>.dump.age` (the database), `ayat-db-<time>.vault.age`
(the keys), and the `.sha256` of each. All four go into the folder `$COPY`, and nothing else.

**The newest copy is not always the right one.** When rows were destroyed, take one from before that
moment.

**The database, from GitHub:**

```sh
gh run list --workflow db-backup.yml --branch develop --event schedule --limit 600
gh run download <run id> -n db-backup-<run id> -D "$COPY"
```

- The list goes back about 90 days, six starts a day, the newest first. Only about one start in six
  made a copy.
- When `gh` finds no file of that name, this run made no copy. Take the run before it. A red run can
  hold a good copy.
- A copy that was started by hand stands under `--event workflow_dispatch`.
- **Never take the file of a pull request.** Your public key stands in the repository. So a stranger
  can lock a file with it that your key opens like a real one.

**The vault,** and the database too when GitHub does not answer: folder `nightly/` at the second
company (sign in to the account), or in our MinIO (docs/45 §7 shows how to open it).

```sh
(cd "$COPY" && sha256sum -c ./*.sha256)
```

Good: each line ends in `OK`.

No vault file? Go on without it: leave out the lines with `names.sh` and `needs.sh` in step 4, and
step 9. Then you type the keys in at step 13, from your password manager. If the lost project still
opens, step 5 shows how to read them there.

### 4. Try it on this computer first

```sh
bash "$R/open.sh"

export TARGET_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
ALLOW_MOVE=1 bash "$R/start.sh"
bash "$R/load.sh"
bash "$R/compare.sh"

LOCKED="$COPY" bash "$R/names.sh"
NAMES="$WORK/names.txt" bash "$R/needs.sh"
bash "$R/sending.sh"
```

| Script       | Its last line when it is good                                                      | What it did                                          |
| ------------ | ---------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `open.sh`    | `… is open: … entries`                                                             | Checked the file and opened it                       |
| `start.sh`   | `a local database stands at the migrations of the copy, sign-in tables fit`        | Made an empty database with the tables of that day   |
| `load.sh`    | `the rows of … tables are loaded`                                                  | Put all rows in                                      |
| `compare.sh` | `the restored database is the copy: 0 differences`                                 | Compared both                                        |
| `names.sh`   | `the names of the saved keys are open`                                             | Read the names in the vault file, no value           |
| `needs.sh`   | `every key that the restored rows need stands in the copy of the Vault`            | Looked for missing keys                              |
| `sending.sh` | `sending goes off and on again: everything is held, then every value is as before` | Tried the files of steps 8, 12 and 14, in that order |

- `start.sh` takes the migration files that are newer than the copy out of the repository and keeps
  them in `$WORK/aside`. That is right: steps 6 and 7 need the tables of that day. Step 11 brings
  them back.
- Yellow: `the sign-in tables here are … steps newer …`. Then `compare.sh` can be red with
  `other columns` for a table of the schema `auth`, and only that. Go on.
- Red: `the local database has other migrations than the copy …`. Another database of ours stands on
  this computer. `pnpm --filter @ab/db exec supabase stop --no-backup` removes it with its rows.
  Then run `start.sh` again.
- Yellow: `… rights to read belong to … roles that somebody made by hand …`. Go on. It is a role
  that only reads. Step 10 says when it is made again.
- `needs.sh` is red: go on, but write the names down. You type these keys in at step 13.
- Yellow: `… keys are not in the copy of the Vault …`. Go on. They come from the server's `.env` or
  from your password manager.
- `open.sh` or `compare.sh` is red: take another copy. Run `bash "$R/clean.sh"`, empty the folder
  `$COPY`, and begin again at step 3.

### 5. A new project at Supabase

- **First: does the lost project still open?** Then write down what stands on its pages under
  «Authentication»: URL Configuration, Hooks, Rate Limits, and the mail server if there is one of
  our own. Step 10 needs it, and a paused project does not show these pages any more. If you have no
  vault file, read its saved keys now as well, straight into the password manager: SQL Editor →
  `select name, decrypted_secret from vault.decrypted_secrets`.
- **Room for it:** the Free plan allows two active projects. A paused one does not count. So now
  pause the lost project. Do not delete it.
- The same region as the lost one.
- A new, long password out of **letters and digits only**, straight into the password manager. Other
  signs would break the address.
- «Enable Data API»: on. «Grant API access to new tables automatically»: **on**, although the page
  advises against it. Our migrations count on it, and each of our tables has its own rules. «Enable
  RLS on new tables automatically»: off, it adds something that is not in the copy.

When the project is ready: **Connect** → **Session pooler** → copy the address and put the password
in. Then type it here. It is not shown and stays out of the history of the terminal:

```sh
read -rsp 'address of the NEW project: ' TARGET_URL; export TARGET_URL; echo
psql "$TARGET_URL" -X -A -t -c 'show server_version'
psql "$TARGET_URL" -X -v ON_ERROR_STOP=1 -f "$R/sql/new-project.sql"
```

Good: a number that begins with `17`, then three times `ALTER DEFAULT PRIVILEGES`. The file does the
same as the second box above, in case it was off. Without it the platform cannot read its own
tables, and step 7 is red with many differences of the kind `rights`.

### 6. The tables

```sh
(cd packages/db && pnpm exec supabase db push --dry-run --db-url "$TARGET_URL")
(cd packages/db && pnpm exec supabase db push --yes --db-url "$TARGET_URL")
```

The first command only shows the list. It is long, and its last file is the newest one that is left
in `packages/db/supabase/migrations`. The second one makes the tables. Lines that begin with
`NOTICE` are normal. Good when it ends with `Finished supabase db push.`

### 7. The rows

```sh
bash "$R/load.sh"
bash "$R/compare.sh"
```

Good: the same two lines as in step 4. Now they speak of the new project.

- Red: `a worker runs on …` or `… holds rows younger than this copy …`. **This is the wrong
  address.** Somebody works with that database. Nothing was changed. Go back to step 5.
- Red: `… is not the local one and not empty …`. Normal when you run `load.sh` a second time. Look
  at the address in the line. If it is the new project, run it again with the number that the line
  names: `REPLACE=<number> bash "$R/load.sh"`.
- `compare.sh` may be red here for two harmless reasons, because Supabase's own part of the new
  project is newer than your copy:
  - Lines that end in `other columns` and name a table of `auth` or say `in the schema auth`. Go on.
  - A line that begins with `- outside: policy` and ends in `missing`. Run this, then compare again:

    ```sh
    psql "$TARGET_URL" -X -c 'select public.inbox_live_install(), public.presence_install(), public.staff_live_install()'
    ```

    Does it say that `staff_live_install` does not exist? Then the copy is older than the pages of
    the staff: run it again without that last name.

- Any other difference: do not go on. Ask for help. Nothing is live yet.

### 8. Sending off

The copy remembers messages that were waiting. Without this step families would get them again.
Reports that waited for their PDF get it in the copy, and nobody is told: the lost platform may
have done it. One whose PDF had failed gets it when a person asks for it again, also quietly.

```sh
psql "$TARGET_URL" -X -v ON_ERROR_STOP=1 -f "$R/sql/sending-off.sql"
bash "$R/sending-check.sh" held
```

Good: `good: nothing goes out by itself, and no worker can start`. **Do not go on without this
line.**

### 9. The keys back into the vault

```sh
age -d -i "$KEY" "$COPY"/*.vault.age | psql "$TARGET_URL" -X -q -f "$R/sql/vault-load.sql"
```

Good: `… keys put back, … without a name left out`.

### 10. What stands outside the database

A new project has a new address and new keys. All of this must be done **before** step 12.

**a) In the new project** (page «Authentication»). The right values stand in
`packages/db/supabase/config.toml`, in the parts `[auth]`, `[auth.rate_limit]` and
`[remotes.staging.auth]`. Where you wrote down something else in step 5, or have it in the password
manager («Every month»), take that: a person can have changed it on the page.

- **Hooks:** switch on the token hook («Customize Access Token») with the function
  `public.custom_access_token_hook`. Without it everybody can sign in, but nobody has a role.
- **Sign-ups:** «Allow new users to sign up» off, anonymous sign-ins off.
- **URL Configuration:** the site address, and every address in the list of allowed return
  addresses.
- The time a sign-in lasts, the shortest password, and the rate limits. If the lost project sent its
  mails through a mail server of our own, enter that too.

**b) On GitHub** (Settings → Secrets and variables, and Settings → Environments). Change each of
these that is there. Where a line names two, change the ones you find:

| Kind     | Name                                                                         | New value                                                                                                                                                                                                                |
| -------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Secret   | `STAGING_DATABASE_URL`, and `SUPABASE_DB_URL` in the environment `db-backup` | The address of step 5                                                                                                                                                                                                    |
| Secret   | `SUPABASE_DB_PASSWORD`, `STAGING_DB_PASSWORD`                                | The password of step 5                                                                                                                                                                                                   |
| Secret   | `SUPABASE_SERVICE_ROLE_KEY`, `STAGING_SUPABASE_SERVICE_ROLE_KEY`             | Settings → API Keys: the `service_role` key, or the secret key when there is none                                                                                                                                        |
| Secret   | `VITE_SUPABASE_ANON_KEY`, `STAGING_SUPABASE_ANON_KEY`                        | The same page: the `anon` key, or the publishable key when there is none                                                                                                                                                 |
| Secret   | `STAGING_SUPABASE_URL`                                                       | The address of the project, it begins with `https://`                                                                                                                                                                    |
| Secret   | `SUPABASE_JWT_SECRET`                                                        | Settings → JWT Keys: the legacy secret, if the project has one                                                                                                                                                           |
| Secret   | `PROD_READONLY_DATABASE_URL` in the environment `prod-readonly`              | Later. Only the workflow `data-counts` needs it. A person made the role behind it by hand, so no copy brings it back: let a developer make it again, with the right to read every table of `public`, also the later ones |
| Variable | `SUPABASE_URL`, `VITE_SUPABASE_URL`                                          | The address of the project                                                                                                                                                                                               |
| Variable | `VITE_SUPABASE_ANON_KEY`                                                     | As above                                                                                                                                                                                                                 |
| Variable | `SUPABASE_PROJECT_REF`                                                       | The id of the project                                                                                                                                                                                                    |
| Variable | `DB_POOLER_HOST`                                                             | The host in the address of step 5: what stands between `@` and `:5432`                                                                                                                                                   |

**Set the five variables even if they were empty before.** Where one is empty, a workflow falls back
to the lost project.

**c) On the server,** file `.env` in the folder of the platform: the deploy writes the new address
and keys into it by itself. `SUPABASE_ANON_KEY` you change by hand, if it stands there. So also these
five, each only if it stands there: change it or remove its line. **`SUPABASE_ROWS_URL` first: with
the old value the new api goes on reading the lost database.** Then `SUPABASE_SECRET_KEY` (the old
key goes before the new one), `AUTH_ISSUERS`, `WORKER_KICK_SECRET` and `GOOGLE_STATE_SECRET`. When
the server is lost too, set it up again first (docs/09); the keys that are in no copy come from your
password manager («Vault secrets a restore needs»).

**d) For the phone apps** (expo.dev, both projects, environments `preview` and `production`):
`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

### 11. The newer changes of the database

```sh
git restore packages/db/supabase/migrations
(cd packages/db && pnpm exec supabase db push --dry-run --db-url "$TARGET_URL")
(cd packages/db && pnpm exec supabase db push --yes --db-url "$TARGET_URL")
```

This makes the changes that came after the copy. Often there are none, and that is good too.
`start.sh` said in step 4: `… of them older than the newest in the copy`. Was that number not `0`?
Then add `--include-all` to both commands.

Were there changes? Then do step 8 once more: a new change can bring work of its own that waits.

### 12. Start the platform, still silent

First let the background worker start, or the deploy waits for it and turns red. All switches of
step 8 stay off, so no WhatsApp message, no push to a phone and no calendar entry goes out:

```sh
psql "$TARGET_URL" -X -v ON_ERROR_STOP=1 -f "$R/sql/sending-on-worker.sql"
bash "$R/sending-check.sh" free
```

Good: `good: nothing goes out by itself, and the worker may start`. When it is red, do step 8 again
and then this step from its beginning.

1. **The server and both websites:** Actions → `deploy-staging` → Run workflow → branch `develop`.
   Leave the boxes as they are. **Not** `env_only`: the websites carry the address of the project
   inside and must be built again. GitHub may ask you to approve the run. Good: it ends green.
2. **The phone apps:** they carry it inside too. Actions → `mobile` → Run workflow → action
   `ota-update`, once with the app `staff` and once with the app `family`. For the family app from
   the store once more, with the profile `production`. If a run refuses because of a «native
   change», that app needs a new build (docs/09).

Never start the api by hand in another way. With an empty `APP_ROLE` it does all background work at
once.

### 13. Look

From now on people can use the platform again. They may have to sign in once more, with the password
they had.

- [ ] Sign in with a **password**, as admin, as a teacher and as a guardian. A code by WhatsApp does
      not come as long as the sending is off.
- [ ] Students, the lessons of this week, payments and a chat look right. A report opens as PDF.
- [ ] «التكاملات» and the WhatsApp numbers: type in every key that `needs.sh` named, or all of them
      when you had no vault file. Connect the Google account again if it does not say that it is
      connected.
- [ ] **Incoming calls of other services** go to the address of our api. When that is the same as
      before, they are right. Look at each service that is in use, whether it paused them in the
      meantime: Meta (each app), Kapso, the old CRM, Evolution, Stripe, LiveKit. Let Stripe send the
      missed events again. WhatsApp messages of the last hours come back by themselves where the
      service still has them.
- [ ] **Files that no copy holds.** Do this today: later the new files of the new project count too.

      ```sh
      psql "$TARGET_URL" -X -q -A -t -v ON_ERROR_STOP=1 -f "$R/sql/files-at-supabase.sql"
      ```

      Good: `in all|0`. Any other number: so many pictures, PDFs or voice notes lie only in the lost
      project and do not open now. Write the lines down for step 15.

- [ ] **What is not in the copy** has to be typed in again: payments, reports, new students and
      changed lessons since the time of the copy. Ask the teachers and the sales team now.

### 14. Sending on

Everything that the old platform sent after the time of the copy is unknown to the new one. So a
reminder, a rating, a report or an alert of the last hours can go out a second time, and a lesson
can stand twice in the Google calendar. When that would be bad, wait some hours: reminders of
lessons that are over do not go out any more.

1. The switches back to what they were:

   ```sh
   psql "$TARGET_URL" -X -v ON_ERROR_STOP=1 -f "$R/sql/sending-on-switches.sql"
   ```

2. Actions → `deploy-staging` → Run workflow, this time **with** `env_only`. It starts the api and
   the worker again, because they remember the old switches for a minute or longer.
3. Look into «المحادثات» for some minutes: does a message go out and arrive?

A report that waited for its PDF in the copy gets it; one whose PDF had failed gets it only when an
admin makes it again. No message goes to the family in either case: most likely the old platform has
sent it since. Such a report does not show in the family portal by itself, because it was never sent
from here; staff see it.

Other heavy work that waited in the copy and can itself reach somebody is not held but ended
(`stopped`, code `restored`), and the worker removes those rows a week later: asking for it again is
a decision of the academy. Today no such work exists.

What else waited in the copy stays held. Most of it was sent long ago. This shows how much there is of
each kind, for example `message|report_ready|12`:

```sh
psql "$TARGET_URL" -X -q -A -t -v ON_ERROR_STOP=1 -f "$R/sql/sending-held.sql"
```

Normally you leave it as it is. If one kind must still go out, put the first two words of its line
in here. Families who got the message before the loss then get it a second time:

```sh
psql "$TARGET_URL" -X -q -A -t -v ON_ERROR_STOP=1 -v kind=message -v name=report_ready \
  -f "$R/sql/sending-held-go.sql"
```

Good: `… let go`.

### 15. Afterwards

1. Actions → `db-backup` → Run workflow, with the box for the restore test ticked. The new project
   needs a copy of its own today, and this proves it.
2. **Clean this computer:**

   ```sh
   bash "$R/clean.sh" && rm -rf "$COPY"
   ```

   Good: no red line. It removes the opened copy and the database on this computer.

   **Then take your key away again,** before you close the terminal. Did you copy the file to `$KEY`,
   or type it in from paper? Delete it there: `rm "$KEY"`. Does `$KEY` name the file on the USB stick
   itself? Delete nothing, and take the stick out. Now close the terminal.

3. The old id of the project and the old host of its address still stand in the code, for example in
   `packages/db/supabase/config.toml` and as a fallback in some workflows. Let a developer search
   the whole repository for the old id and the old pooler host, and replace both.
4. Switch the workflow `lane-automerge` on again. From now on changes may be merged again.
5. Keep the lost project paused for some weeks. **Delete it only when step 13 said `in all|0`.**
   Otherwise save its files first: Supabase → the paused project → **Download backups** → **Storage
   objects**. Let a developer put them into MinIO.

### Vault secrets a restore needs

The vault file holds them all, and step 9 of «Restore» puts them back. Until you have opened a vault
file with your key once, also keep them in your password manager, never in this repository:

- **Keys of the services** (`integration:<KEY>`, entered in «التكاملات»): `WA_ACCESS_TOKEN`,
  `WA_APP_SECRET`, `WA_VERIFY_TOKEN`, `WA_CHAT_ACCESS_TOKEN`, `WA_CHAT_APP_SECRET`,
  `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_CLOUD_API_KEY`, `LIVEKIT_CLOUD_API_SECRET`,
  `EXPO_ACCESS_TOKEN`, `WEB_PUSH_VAPID_PRIVATE_KEY`,
  `KAPSO_API_KEY`, `KAPSO_WEBHOOK_SECRET`, `GOOGLE_CLIENT_SECRET`, `WACRM_API_KEY`,
  `WACRM_WEBHOOK_SECRET`, `CALLS_TURN_SECRET`, `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`,
  `GIPHY_API_KEY`, `EVOLUTION_API_KEY`, `MINIO_SECRET_KEY`.
- **For each WhatsApp number** (`wa_number:<id>:<name>`): `access_token`, `app_secret`,
  `evolution_token`, `evolution_cloud_token`, `evolution_proxy_password`.
- **For each Meta app** (`wa_meta_app:<id>:<name>`): `app_secret`, `verify_token`, `access_token`.
- **Google** (`google:refresh_token`): do not copy it by hand. If it is lost, connect the academy's
  Google account again (docs/24).

**In no copy at all:** what stands only in the server's `.env`, such as `FEEDBACK_TOKEN_SECRET`,
`LOGIN_CODE_PEPPER`, `RECORDING_S3_*`, `MINIO_EGRESS_*`, `WORKER_KICK_SECRET` and
`GOOGLE_STATE_SECRET` (docs/09, row «Stays in env»). Keep these
in the password manager too.

## Every month (owner, about 10 minutes)

The machine opens and compares a copy every week. These things only you can check:

- [ ] Actions → `db-backup`: the newest file `db-backup-<run id>` is less than 30 hours old, and the
      last green job `restore` is less than 9 days old. Look only at runs named «Scheduled» or
      «Manually run», never at the run of a pull request.
- [ ] **Your key and the second company.** Sign in there. Download the newest four files of one
      time: the database, the vault, and the `.sha256` of each. No program of ours can read that
      store. Prepare a computer as in step 2 of «Restore», put the files into `$COPY`, and open both
      with the key from your offline place:

      ```sh
      (cd "$COPY" && sha256sum -c ./*.sha256)
      bash "$R/open.sh"
      LOCKED="$COPY" bash "$R/names.sh"
      bash "$R/clean.sh" && rm -rf "$COPY"
      ```

      Good: two times `OK`, then `… is open: … entries`, then
      `the names of the saved keys are open`.

      **Then take your key away again,** before you close the terminal. Did you copy the file to
      `$KEY`, or type it in from paper? Delete it there: `rm "$KEY"`. Does `$KEY` name the file on the
      USB stick itself? Delete nothing, and take the stick out. Now close the terminal. This key opens
      every copy that anybody can download from GitHub.

- [ ] MinIO holds the four files of the last two days (docs/45 §7 shows how to look).
- [ ] Supabase → Usage: is the number in `DB_OTHER_PROJECTS_MB` still right?
- [ ] The password manager holds what stands on the pages «Authentication» of the live project: URL
      Configuration, Hooks, Rate Limits, and the mail server if there is one of our own. It is in no
      copy. Write it down again when somebody changed it.
- [ ] The password manager holds the password of the server, the keys that are in no copy («Vault
      secrets a restore needs»), and the key `ayat-backup.key` is also on paper or a USB stick.

If one box fails, repair it before anything else.

## For developers

The scripts and their tests: `tools/scripts/storage/database/`.

- `backup/`: `plan/` decides what a start does, and whether it tests the copy; the `.sh` files are
  the steps; `tests/workflow*.test.ts` holds the wiring: which step has which secret, and what still
  runs when a store is down. The plan finds the steps by name in older runs: a step that gets a new
  name loses its past. That is also true for `Compare the restored copy`, and for the jobs `dump`
  and `restore`: they must not get a display name.
- `restore/`: the scripts of «Restore» and of the weekly test. They are the same files. `sql/` holds
  what the scripts ask, and what a person runs by hand at the new project. `install.sh` brings only
  what they need: beside an opened copy no other package has a place.
- `owner-keys.txt`: the public keys that lock every copy. `keys.sh` says what a public key is. The
  step `Check the switch` reads the file before each copy, and `backup/tests/owner-keys.test.ts`
  before each merge: without a key in it, that test is red. A pull request that changes one of the
  two does not merge itself on the label `priority` or `reviewed`: the owner merges it
  (`tools/scripts/automerge/reviewed.ts`).
- `tools.sh` brings age from its own release, pinned by its version and by one SHA-256 for each kind
  of computer. The package of Ubuntu does not know the kind of key we use.
- `.github/workflows/db-restore-check.yml` runs all of it with invented rows on each pull request
  that touches these files, breaks the database in many ways, and wants each of them found. Its job
  `lock` proves that the lock of the test finds its way to the job that makes the copy.

A new switch that sends something, a new kind of key in the vault, a new rule on stored files, or a
new schema has to be known here too. Tests turn red when one is missing.
