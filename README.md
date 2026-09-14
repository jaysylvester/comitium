# Comitium

Forum software built with Citizen 2.0. Development runs Node.js 24, PostgreSQL 17,
Nginx, and BrowserSync through Docker Desktop.

## Development on macOS

Open <https://dev.comitium.com>. The hostname must resolve to `127.0.0.1`.
`./scripts/dev start` creates or refreshes its ignored mkcert leaf certificate.

The initial migration also needs the protected source configuration, database dump,
and avatar archive described in [the local handoff](docs/migrations/docker-local-handoff.md).
To convert the source configuration without printing secrets:

```sh
node scripts/migrate-source-config.mjs /protected/path/to/comitium.json
```

The generated `.env` is mounted into the app and contains only the non-superuser
application database credential. A newly initialized empty volume asks you to choose
the `postgres` administrator password at a hidden prompt. The initialization container
is immediately recreated without that value, and no project file retains it. This uses
PostgreSQL's built-in administrator; it does not create another admin.

Daily commands:

```sh
./scripts/dev start             # Start attached to live logs
./scripts/dev start --build     # Rebuild images, then start
./scripts/dev stop              # Stop while retaining containers
./scripts/dev restart
./scripts/dev status
./scripts/dev logs
./scripts/dev test
./scripts/dev destroy           # Keep PostgreSQL and named data volumes
./scripts/dev compose ARGS
```

`./scripts/dev` is the development command interface. The other `dev-*` files are
internal helpers for certificate validation and guarded database/avatar operations;
they are kept separate so those safety checks remain easy to review. The entry point
finds the repository root itself, so it can also be invoked by absolute path from
another working directory. Database and avatar restore inputs must remain absolute.

Repository checks:

```sh
npm run lint
npm run test:compose
```

Ctrl+C stops the attached stack while retaining its containers. Nginx refreshes Docker
DNS while it runs, so app and asset containers can be recreated without recreating the
proxy.

Application logs are available in `logs/`. Postico connects to
`127.0.0.1:${POSTICO_PORT:-5433}` as `postgres`. The migrated final volume uses the
name `comitium-postgres`. Set or change its administrator password directly through
PostgreSQL's hidden prompt, entering your choice twice, and save that choice in Postico:

```sh
./scripts/dev postico-password
```

The app continues to use only the non-superuser `comitium` role in `.env`.

## Backup and recovery

Backups default to the protected `~/Documents/comitium-docker-migration-dev/backups`
directory. Restore accepts only an empty database, so select a fresh
`POSTGRES_VOLUME` for rehearsals or replacement rather than overwriting existing data.

```sh
./scripts/dev db-backup
./scripts/dev db-restore /absolute/path/to/backup.dump
./scripts/dev avatars-restore /absolute/path/to/avatars.tar.gz \
  /absolute/path/to/avatars-files.sha256
```

The avatar restore likewise requires an empty `web/avatars` directory and verifies
every file before copying it into place.

The development smoke suite is migration acceptance for the restored forum dataset.
Its representative topic, member, content, and avatar checks intentionally assume that
dataset is present.

## Production status

Comitium currently has no production deployment. `compose.production.yaml` and the
production proxy are provisional future-deployment artifacts. They require a selected
host, hostname and certificates, reviewed data initialization, backups, and acceptance
before use. A future deployment keeps the canonical `comitium` Compose project and
database names, producing service names such as `comitium-app-1` and
`comitium-db-1`; its separate host supplies the environment boundary. Original Trilogy
consumes Comitium as its forum core but has its own data, configuration, deployment,
and migration acceptance.

See [the migration plan](docs/plans/docker-migration.md) and
[the implementation addendum](docs/migrations/docker-implementation-addendum.md).
