# Docker implementation addendum

This dated implementation record supplements the migration plan and captures issues
that should inform the later `/Users/jay/Projects/originaltrilogy` migration. Do not
copy Comitium identities, credentials, data paths, or acceptance claims into that
project.

## 2026-09-12 implementation observations

- The VM requires password authentication until the local public key is installed.
  The configured shortcut is `ssh-dev.comitium.com`, which expands to
  `ssh comitium@dev.comitium.com`. Automation should verify key access before starting
  a large transfer; passwords must not pass through chat or command arguments.
- The outer bundle checksum contains a relative filename. Run `shasum -a 256 -c`
  from the bundle's containing directory. After extraction, run the inner
  `SHA256SUMS` check from the extracted directory. Running either from another working
  directory reports a safe but misleading missing-file failure. The coordinated final
  export had the inverse portability problem: `SHA256SUMS` contained absolute VM
  `/tmp` paths. Preserve that original manifest as evidence, strip only its directory
  prefix into the checker input, and verify the copied files by basename.
- The prepared bundle was based on `a02aa2f`; the VM had advanced to `fc11b9f`, a
  documentation-only commit, by implementation time. Current configuration and
  lockfile checksums still matched the prepared copies. Compare revisions and inputs
  independently rather than treating any revision change as a data change.
- No process manager or service unit starts Comitium on the VM. Node 22.13.0 is loaded
  only by the login shell, and the app was not running when implementation began. The
  baseline therefore required a temporary manual `node app/start-dev.js` run. Record
  both the expected command and the observed initial stopped state for Original
  Trilogy; do not infer supervision from an Nginx upstream definition.
- Citizen 1 development debug output serializes the legacy config, including fields
  that contain credentials. Avoid collecting broad development stdout from the old
  process. Citizen 2 keeps passwords out of `app.config`, and the local development
  mail transport logs messages without using or exposing the preserved mail password.
- The source Nginx files disagree on forwarded headers and contain no explicit upload
  size. The effective `nginx -T` capture still requires interactive sudo. The Docker
  proxy sends both standardized and X-Forwarded metadata and sets a 6 MiB body limit,
  leaving room for multipart overhead above Citizen's 5 MiB avatar action limit.
- Docker Desktop presents loopback clients to a published Nginx container as the bridge
  gateway and does not add an original-client header. Passing `$remote_addr` therefore
  recorded `172.21.0.1` in the application audit log. Because development ports are
  bound only to host loopback, the development proxy now forwards `127.0.0.1`
  explicitly. Keep production on `$remote_addr`; do not copy the development constant
  into a Linux production proxy.
- The inherited npm cache was not writable from the implementation environment. An
  isolated cache under `/private/tmp` allowed the lock update without changing home
  directory ownership. npm also normalized the GitHub dependency to an SSH resolved
  URL during that workaround; restore the lock entry to HTTPS so container builds do
  not require a developer SSH key. Both `package.json` and the tracked lock now use the
  reviewed commit hash rather than the moving `2.0` branch, and a clean image `npm ci`
  resolved that exact HTTPS entry. `npm ls` still renders the installed Git dependency
  with npm's canonical `git+ssh` display; inspect the lock's `resolved` value and prove
  a keyless container build rather than treating that display as the transport used.
- Application hot replacement and browser reload are separate watchers. Citizen must
  poll controllers, models, helpers, hooks and views inside the app container; the
  assets container also watches those paths to notify BrowserSync. Restricting Gulp
  to CSS/JS alone breaks the browser-reload acceptance case.
- The current locked Sass/autoprefixer toolchain rewrites the committed minified CSS
  even when a source file is merely touched. The watcher check proved the build path,
  then restored the generated bundles to their pre-test bytes so an unrelated theme
  output change did not enter this migration. Review and accept regenerated assets as
  separate work.
- A final source refresh cannot be restored over the accepted database volume because
  the guarded restore requires an empty target. This migration restored and compared
  the coordinated dump in `comitium-dev-postgres-final`, switched the default volume,
  and used the earlier volume as a temporary recovery point. The disposable
  account/avatar checks ran before the switch; the active database and avatar tree
  match the frozen source pair. After acceptance, the final physical PostgreSQL 17
  data was copied while stopped into the consistently named `comitium-postgres`
  volume and revalidated before the migration-stage volumes were removed.
- PostgreSQL has two local credentials with separate consumers. The app receives only
  the non-superuser `comitium` password from `.env`. There is no separate administrator
  account: the built-in `postgres` role is the Postico administrator. A fresh empty
  volume prompts twice, passes the choice only to a one-off initializer, and removes
  that container before creating the normal database container. Normal development
  and provisional production Compose contain no administrator-password key, file, or
  secret. The user set the migrated final volume's `postgres` password through
  `./scripts/dev postico-password`; its value was never passed to the project or agent.
- The official PostgreSQL image starts a temporary Unix-socket-only server while it
  runs first-boot scripts. A hostless `pg_isready` can therefore report healthy before
  the app role exists. The healthcheck now connects to `127.0.0.1`; a disposable
  first-boot run confirmed that the initializer reaches healthy only after the real TCP
  server starts, then removes itself before the credential-free normal container runs.
- Read the external database volume name from rendered Compose JSON in the initializer.
  Reading `POSTGRES_VOLUME` separately in shell allowed `.env` and Compose to select a
  different volume from the one the script inspected or created. An explicit override
  test confirmed that initialization and Compose now resolve the same name.
- Keep the conventional ownership model consistent across migrations: built-in
  `postgres` owns the database, tables, sequences and other restored objects; the
  existing application login retains its username/password and receives table CRUD
  plus required sequence access. The pinned reference initially made its application
  role the bootstrap superuser; do not copy that arrangement. Revoke database
  `TEMPORARY` and public database/schema/object privileges as well; the application
  requires `CONNECT`, schema `USAGE`, table CRUD, and sequence `USAGE, SELECT` only.
- A later jaysylvester.com role inventory found that its application-named role was
  OID 10, PostgreSQL's bootstrap superuser. PostgreSQL refuses to remove `SUPERUSER`
  from that role. Inspect OID 10 before preparing any role migration; if it has the
  application name, rehearse renaming that role to `postgres` and recreating the app
  role with its preserved SCRAM verifier instead of attempting to demote it. Comitium
  did not require that workflow: its source inventory already had separate roles, and
  the accepted volume has OID 10 named `postgres` plus `comitium` at OID 16385 with no
  elevated attributes. `postgres` owns the database, 24 tables and 11 sequences. The
  first-boot script and Compose boundary check now also reject an app role equal to the
  bootstrap administrator. Repeat this OID check for Original Trilogy rather than
  inferring role history from its current names.
- The first target restore attempt stopped before importing data because a shell-quoted
  table-count query passed literal octal escape text to PostgreSQL. Use
  `schemaname = current_schema()` for the empty-target guard and test the guard against
  both empty and populated databases before relying on it.
- The rehearsal Compose project published the same default Postico port as the final
  project, so final initialization could not bind `127.0.0.1:5433`. The new volume was
  verified empty before removal and retry. Stop the rehearsal container before final
  initialization or give every concurrent rehearsal an explicit unused host port.
- Restarting the database and app while leaving the original Nginx configuration
  running changed the app container address and left Nginx holding the former address,
  producing 502 responses even after Citizen became ready. Development and production
  proxies now resolve variable upstreams through Docker's embedded DNS with a 10-second
  validity period. Recreating app and assets while retaining the same proxy container
  passed the full smoke suite. Citizen development startup can briefly return 502 while
  it validates the application tree, so the smoke test retries the first route for up
  to 45 seconds.
- Citizen 2 emitted cookie attributes without spaces (`;Secure;`). The initial smoke
  assertion expected `; Secure` and failed despite a correct Secure cookie. Accept
  optional whitespace when checking structured HTTP header attributes.
- Development initially inherited the production-style 30-day static cache directive.
  The imported jaysylvester.com record made the intended distinction clear; development
  now returns `Cache-Control: no-store`, while the provisional production proxy keeps
  long-lived static caching pending target review.
- A literal Nginx upstream name is resolved while configuration loads, which made a
  standalone production syntax test require a fake `app` host mapping. The variable
  upstream used for live Docker DNS also removes that test-only requirement.
- A production startup probe first copied the JSON-quoted `.env` representation of the
  app password directly into a secret file, causing expected authentication failures.
  Decode environment-file syntax before making a file-based test secret. This was a
  probe error, not an application secret-reader error.
- `status` is a read-only zsh parameter on macOS. A readiness command that used it as a
  shell variable failed before checking the container; use a task-specific name such as
  `probe_http_code` in operator snippets.
- Quote URLs with query strings in zsh test commands. An unquoted BrowserSync polling
  URL was expanded as a filename pattern because of `?` and `&`; the quoted retry and
  the repository smoke suite passed.
- Do not test PostgreSQL password reuse from `127.0.0.1` inside the database container.
  The official image's generated host rules trust container loopback, so such a probe
  succeeds without validating the password. A peer-container SCRAM test is meaningful;
  it confirmed the app credential authenticates as `comitium` and is rejected for
  `postgres` after the user set the administrator password.
- Node 24 image installation reported inherited dependency advisories (72 across the
  full development tree and 7 after production pruning). The successful asset build
  also reports Sass `@import`, global-function and mixed-declaration deprecations plus
  stale Browserslist data. These are follow-up dependency/theme work; do not mix broad
  dependency or Sass rewrites into a data/runtime migration without separate review.
- `mkcert` generated a valid leaf for `dev.comitium.com`, localhost and both loopback
  forms, but its first message made CA trust ambiguous. `mkcert -install` confirmed the
  system and Firefox stores, and the normal-hostname smoke suite passed without an
  insecure TLS bypass. Leaf generation alone is insufficient evidence; test a real TLS
  client afterward.
- Native browser automation initially reported that no browser surface was available,
  but the repository instruction pointed to Playwright MCP and that interface was
  available through the lazy tool inventory. Check both paths before recording a manual
  browser gap. Playwright exposed two existing presentation issues outside the Docker
  migration scope: `/favicon.ico` returns 404, and public/private topic-start forms use
  `undefined - Original Trilogy` as the document title even though their visible heading
  is correct.
- A direct database group change did not alter an already-running user session. Signing
  out and back in loaded the new permissions correctly. Comitium's actual upgrade and
  ban controller actions explicitly end affected sessions; preserve and test that
  invalidation behavior when Original Trilogy's administrative flows are exercised.
- The initial Compose project name produced container names such as
  `comitium-dev-app-1`, which was unnecessary for a development-only repository. The
  default project is now `comitium`, producing `comitium-app-1`, `comitium-db-1`, and
  `comitium-proxy-1`. Development image tags are explicit so the project rename does
  not change image identity. The restored database is an external named development
  volume; the initializer creates it explicitly before the one-off bootstrap. This
  avoids Compose ownership warnings when a verified volume was created by a rehearsal
  project. Keep the environment in hostnames, configuration, and deployment metadata
  where it carries meaning instead of repeating it in every local container name.
- Apply the same rule to production. Because the deployed stack is on a separate host,
  its canonical project, PostgreSQL database and persistent volumes remain `comitium`,
  `comitium`, `comitium-postgres`, `comitium-avatars` and `comitium-logs`. The
  base Compose file declares the project name, producing `comitium-app-1`,
  `comitium-assets-1`, `comitium-db-1` and `comitium-proxy-1` where those services are
  present regardless of the checkout directory. The production overlay inherits the
  canonical volume names, and the Compose boundary check rejects a production resource
  name containing `production`. Use temporary suffixes only for same-host rehearsals.
  Original Trilogy should replace `comitium` with its own canonical site namespace
  without appending an environment.
- The imported `docs/migrations/citizen-2.md` is a jaysylvester.com reference record.
  Its namespace, Handlebars, mail behavior, database size, production history, and
  cache-buster decisions are not Comitium requirements. Reusable findings confirmed
  here include the exact Citizen commit, direct HTTPS lock entry, project config module,
  polling, `.env` loading, fail-closed CORS, and service-scoped production secrets.
  Comitium replaces the reference proxy-recreation rule with live Docker DNS and
  intentionally retains Pug, `+_layout`, its
  `comitium` namespace, real helpers, and its controller-level theme cache buster.
- The production proxy intentionally includes the committed SCSS sources and
  sourcemaps. They are small, contain no credentials or private data, and make browser
  debugging practical; normal page loads do not request them. Removing them would add
  a packaging distinction without a security or runtime benefit for these reviewed
  source files.
- The discussion introduction and footer disclaimer came from the authoritative but
  ignored source JSON. Carrying them into tracked `citizen.config.js` would make the
  Original Trilogy wording the upstream default for every future Comitium install.
  Those two values now use neutral Comitium copy; Original Trilogy should restore its
  deployment-specific wording in its own independently reviewed configuration.
- The Compose credential-boundary checker is exposed as `npm run test:compose` and is
  documented alongside lint. The development assets service reuses the app development
  image, and the app relies on the Dockerfile `CMD`, avoiding duplicate builds and
  duplicate command declarations.
- The smoke suite intentionally checks representative rows from the restored forum. It
  is migration acceptance rather than an empty-install test; the README now makes that
  dataset requirement explicit.
- The development assets service uses `pull_policy: never` because it intentionally
  reuses the locally built app development image. This prevents a bare Compose pull
  from treating `comitium-app:development` as a registry image. The database initializer
  reads the rendered volume name with Node's synchronous stdin expression. The shorter
  form is equivalent and easier to audit than manual stream assembly.
- The copied command layout initially exposed three redundant layers for ordinary use:
  npm `dev:*` aliases called `scripts/dev`, whose start command called `dev-up`, which
  then called `dev-compose`. The npm aliases were removed and the Compose/start wrappers
  were folded into `scripts/dev`, leaving it as the sole public development interface.
  Keep the certificate, first-boot initialization, backup, database restore, and avatar
  restore helpers separate because they contain substantial validation and recovery
  guards.
  Comitium has no production command yet because there is no production target; add one
  public `scripts/prod` interface when that deployment is designed.
- The consolidated `scripts/dev` initially inherited the caller's working directory and
  named its selected operation `command`, alongside the shell's `command` utility used
  for Docker detection. The namespaces do not conflict, but `subcommand` is clearer.
  The entry point now changes to its repository root before resolving project files, so
  it works from any directory. Restore inputs remain explicitly absolute paths.

## Verification record

- Citizen commit under review: `c6610ace80046f294ac85d358a75fd6f3880f6fd`.
- Citizen test suite on local Node 24.13.1: 37 passed, 0 failed, 1 networking test
  skipped because the test environment could not listen on a local port. The full
  Docker Node 22 run passed all 38 tests.
- Source baseline, run temporarily on Node 22.13.0: `/`, `/discussions`, and `/members`
  returned 200; `/content/id/1` returned 301; invalid topic and missing routes returned
  404; Nginx served the root and light theme CSS over HTTPS.
- Preliminary and coordinated final migration inputs passed SHA-256 verification. The
  final source dump restored transactionally into PostgreSQL 17 and matched protected
  source evidence exactly for all 24 table counts, all 11 sequence states,
  representative joins, columns/defaults, constraints, indexes, and extensions.
- The stopped accepted PostgreSQL 17 data was copied into `comitium-postgres`; the new
  active mount again matched the protected source evidence byte-for-byte at the
  sanitized evidence level. The old final, disposable acceptance, and rehearsal
  volumes were then removed. The protected logical dump, avatar archive, checksums,
  restore drill, and comparison evidence remain outside Docker.
- The built-in `postgres` role owns the final database, all 24 tables, and all 11
  sequences. `comitium` is a non-superuser with no createdb/createrole rights, owns no
  relations, cannot create in `public`, has no database TEMP privilege, and has CRUD on
  24/24 tables plus `USAGE, SELECT` on 11/11 sequences. Public database privileges are
  revoked. The app can query normally and its attempted public-table DDL was rejected.
- The normal database container contains no `POSTGRES_PASSWORD` or
  `POSTGRES_PASSWORD_FILE` environment key. A disposable fresh-volume test confirmed
  the hidden double prompt, one-off initializer removal, conventional built-in role,
  and credential-free normal container. The active final role now has the password hash
  created by the user's hidden-prompt command, while the app password cannot authenticate
  as `postgres`; Postico connection verification remains an operator step.
- Avatar archive inventory: 59,380 files and 272,248,822 content bytes. Target restore
  and every per-file SHA-256 check passed against the coordinated final manifest.
- Development and production app images built from the pinned lock. The production app
  runs as UID/GID 10001, excludes `.env`, legacy JSON and development dependencies,
  includes required resources, has writable log/avatar paths, and includes
  GraphicsMagick. Development GraphicsMagick identify/crop/resize checks passed.
- Development/provisional-production Compose credential-boundary checks pass. App,
  assets, and proxy receive no administrator credential; provisional production uses
  file secrets only for the app database role and mail transport. Production Nginx
  syntax passed, and an isolated production-mode app probe reached HTTP 200 with only
  secret-file paths in its environment.
- Trusted normal-hostname smoke tests pass for HTTP redirect, index, discussions,
  members, representative topic/member/content routes, legacy redirect, 404 behavior,
  both theme bundles, shared JS, a migrated avatar, Secure cookies, same-origin
  BrowserSync, and rejected cross-origin GET/preflight with no allow headers.
- Citizen controller polling cleared cache and reinitialized the touched controller.
  Gulp polling rebuilt both themes and notified BrowserSync. The editor-visible
  `logs/email.log` path was created by a development registration message.
- Playwright drove disposable registration, activation, remembered Secure sign-in,
  account access, dark-to-light theme persistence, reactivation after an e-mail change,
  password reset and new-password sign-in. It also verified a 200-by-200 JPEG upload,
  immediate avatar display, invalid-file handling, a public-topic preview/create flow,
  reply preview/create/edit, subscribe/list/unsubscribe, new-member topic/private-topic
  restrictions, private-topic creation, invited-member access/reply, guest exclusion,
  moderator lock/unlock, and the loopback banned-IP 403 path. Earlier HTTP acceptance
  covered 413 rejection above the 6 MiB proxy limit and avatar persistence through
  app/proxy recreation. All browser mutations stayed in the disposable database; its
  rows are absent from the active clean final source pair.
- Database/app restart, independent app and assets recreation while retaining the same
  proxy container, retained stop/start, and destroy/start all recovered. The database
  count and avatar checksum persisted.
- A protected logical backup created through the restricted app role passed SHA-256 and
  archive verification, restored transactionally into an empty disposable PostgreSQL
  17 volume, and matched the frozen source evidence exactly. The disposable volume was
  removed and the protected backup/evidence retained outside the repository.
- A later comparison with the reference project's revised maintenance scripts added an
  application-role validity check before grants, an output-name collision guard, and
  clearer archive and service-state errors. New backups run `pg_dump` as the local
  `postgres` maintenance role so they cannot omit a future object that the application
  cannot read. This requires no administrator password, does not expose that role to the
  app, and retains the safe snapshot and archive verification already proven above.
- The reference role guard attempted to fail with `\quit 1`. PostgreSQL 17's `psql`
  reported `1` as an ignored extra argument and returned success, so a caller could
  mistake the refused role for an applied grant set. Comitium raises a SQL exception
  under `ON_ERROR_STOP` instead. Test both the valid app role and a deliberately invalid
  `postgres` role when adapting this guard for Original Trilogy.
- The reference restore now replaces a populated development database in place. Comitium
  deliberately retains its empty-volume restore rule: replacement requires choosing an
  explicit fresh `POSTGRES_VOLUME`, which also preserves the old volume as rollback.
  If routine in-place replacement becomes useful, add it as an explicit restore option
  rather than silently changing the existing command's destructive scope.
- Database backup alone does not capture `web/avatars`. The current avatar command
  verifies and restores a protected source archive, but it does not create ongoing
  avatar backups or coordinate them with a database snapshot. Original Trilogy's
  production design must capture the database and avatars under one write freeze,
  checksum both off-host artifacts, and test them as a matched recovery set.

## Remaining operator and future-production checks

- The `postgres` password has been set through `./scripts/dev postico-password`. Save
  it in Postico and verify a loopback connection to port 5433 as `postgres`.
- Playwright covered both theme selection paths and the functional browser flows listed
  above. A human visual review of both themes and a complete desktop-browser process
  restart remain operator checks; the remembered cookie itself was verified as Secure,
  HttpOnly, persistent, and able to identify the user after the app session restarted.
- Representative moderation covered lock/unlock and banned-IP enforcement. Move,
  merge, trash/recovery, and the full user-administration/cleanup UI were not exercised;
  include them in Original Trilogy's production acceptance if that deployment depends
  on those operator workflows.
- The source VM's effective `nginx -T` still requires interactive sudo. This does not
  block the accepted local development proxy; obtain it before deriving a future
  production configuration or the Original Trilogy production proxy.
- Comitium has no production deployment. Hostname/certificates, process recovery,
  backup destinations, off-host recovery, deployment commands, reboot/crash drills,
  production mail delivery, and production browser acceptance remain target-dependent.

Keep credentials, user rows, private message content, and full debug logs in protected
local storage only.
