# Our own database set

The free programs that the database provider runs, on a machine of our own: Postgres, sign-in, rows
over HTTP, live updates, files and the gateway in front of them. Nothing uses the set yet. The
workflow `database-set` starts it every night from nothing, runs all migrations and the journeys
against it, and writes down the memory of each part.

| File                               | What it is                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------- |
| `versions.env`                     | the only place with the numbers of the six images, each with its fingerprint     |
| `settings.env`                     | settings that are no secret; the twins of `config.toml` are held equal by a test |
| `compose.yml`                      | the six parts, their limits, their network and the two ports on this machine     |
| `postgres/`                        | users, who may come in from where, limits                                        |
| `gateway/`                         | the few ways inside; `keys.lua` asks for a key first                             |
| `start.sh`, `stop.sh`, `update.sh` | the only way it is started, stopped and changed                                  |

## Start and stop

```
node --import tsx storage/database-set/keys/cli.ts <folder>   # in tools/scripts
SET_KEYS=<folder>/keys.env SET_DATA=<absolute folder> deploy/database/start.sh
deploy/database/stop.sh
```

`keys/cli.ts` makes every password and key anew. It needs an empty folder outside the checkout.

- `SET_DATA` holds the database, the root key of the vault and the files. Lose `postgres-config/`
  and no saved key of the vault can be read again: a copy of the data needs that folder, too.
- The passwords in `keys.env` are read at the very first start only. Another file later does not
  change them in the database.
- Only its owner may enter `SET_DATA`: `start.sh` makes it so and refuses a folder that is open.
- `SET_FILES_DOOR=open` opens the way to the files. It is shut otherwise.
- Both ports listen on this machine only. `SET_DOOR_ADDRESS` names one address of a private network
  instead; TLS and the public name belong in front of it. A proxy there must be made known to the
  gateway (`xff_num_trusted_hops`), or all people share one allowance of sign-ins.
- `pg_hba.conf` lets four users in through the door: one for migrations, one for copies of the
  rows, one for counts of the platform's own tables, one for a second server.
- The migrations come after the start: nobody can sign in before they ran.

## Raise a number

1. Change it in `versions.env`, with the fingerprint that `docker buildx imagetools inspect` tells.
   The number of sign-in stands in the weekly restore as well; a test holds the two equal.
2. Wait for a green night, then seven calm days.
3. `update.sh` loads the new images first and changes the parts then. It refuses another major of
   Postgres: that is a move of its own.

The provider promises nothing for a mixture other than the one of its kit. That is what the night is
for. Once a month: compare the numbers with those of the live project and read the notes of the kit.

## What is never typed

- A command that takes data with it. `stop.sh` never does, and a test keeps such words out of here.
- A password or a key in a file of this folder, in a command line or in a log.
- `docker compose up` by hand: only `start.sh` checks the keys and waits for the live part.
