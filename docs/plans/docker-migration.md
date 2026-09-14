# Comitium Docker and Citizen 2.0 migration plan

Status: development implementation and automated acceptance completed on 2026-09-12.
Postico setup, a human visual theme review, and target-dependent production work listed
in the [implementation addendum](../migrations/docker-implementation-addendum.md)
remain. Comitium currently has no production deployment; future production remains
in planning scope and its artifacts are provisional.

This replaces an unchanged copy of the completed jaysylvester.com execution record.
That record is reference evidence for a different application, not acceptance or
production authorization for Comitium. The [VM inventory](../migrations/docker-vm-inventory.md)
and [local handoff](../migrations/docker-local-handoff.md) preserve the preparation
state; the implementation addendum records results and remaining operator checks.

## 1. Scope and execution boundary

The user starts with a local repository clone containing this plan. The implementation
agent connects to the source VM using the user's local connection shortcuts and
retrieves everything else it needs: ignored configuration and lockfile, database,
avatars, runtime/Nginx inventory, and any additional migration inputs. The agent
verifies or regenerates exports as needed; no manual transfers are user prerequisites.

Phase 1: migrate Comitium development from the VM to Docker Desktop on macOS and
upgrade Citizen 1.0.1 to the reviewed Citizen 2.0 branch on Node.js 24. Implement
and verify the application, proxy, database, themes, TLS, lifecycle, and recovery
together on the Mac. Keep the VM and original config/data recoverable until accepted.

Phase 2: prepare for a future Comitium production deployment. There is no existing
Comitium production host to inventory or cut over. Plan the production Compose
overlay, secrets, persistence, TLS, deployment, backup and recovery, then resolve
host-specific details when a deployment target is selected. Production deployment
and acceptance are deferred and do not block completion of the development migration.

Comitium is also the core of the local project at /Users/jay/Projects/originaltrilogy,
whose similar migration will require a production deployment. Keep the Docker
patterns adaptable for that project's independently reviewed migration, with separate
configuration, resources, data and acceptance. Its production inventory and execution
belong to that project. Do not inherit the reference project's DigitalOcean rebuild,
PM2 name, Unix user, PostgreSQL roles, snapshot, or approval claims. A host rebuild
is not authorized by this preparation task. No production changes belong in Phase 1.

Preserve application behavior and credentials. Avoid unrelated dependency upgrades,
schema changes, frontend redesign, shared cross-project proxies, CI/CD, monitoring,
or scheduled backup infrastructure. Focused logical backup and avatar recovery are
included. No implementation files or running services are changed during VM preparation.

## 2. Reference implementation and identities

Reference repository: https://github.com/jaysylvester/jaysylvester.com

Reviewed reference commit: `5712033c441f9063bca4af78bdf69184f3637aaa`.
Use commit-pinned source when copying patterns. Its original plan is available at:
https://github.com/jaysylvester/jaysylvester.com/blob/5712033c441f9063bca4af78bdf69184f3637aaa/docs/plans/docker-migration.md

| Artifact | Reuse and required adaptation |
| --- | --- |
| Dockerfile | Multi-stage dependencies, Git/CA in installer, Node 24, UID/GID 10001; add GraphicsMagick runtime and avatar ownership |
| Compose files | Common db/app/proxy, dev assets, narrow environment, production secrets; unique names and avatar mounts |
| scripts/dev, internal helpers, scripts/prod | One public development command, focused guarded restore helpers, Docker DNS-aware deploy; replace every site identity |
| Gulp/BrowserSync | Return streams, polling, same-origin HTTP upstream; retain both Comitium CSS themes and shared light-theme JS |
| citizen.config.js and app/start.js | Typed config and secret reads; retain Pug, +_layout, sessions, Comitium settings and helpers |
| Nginx | Internal app/assets upstreams and TLS pattern; derive actual routes/limits/headers from Comitium inventory |
| smoke-test | Script pattern only; replace portfolio/contact cases with forum acceptance |

| Deployment input | Development proposal | Future production proposal |
| --- | --- | --- |
| Compose project | comitium | comitium |
| PostgreSQL database | comitium | comitium |
| Database volume | comitium-postgres | comitium-postgres |
| Avatar volume | Host web/avatars bind | comitium-avatars |
| Logs | Host logs bind | comitium-logs |
| Hostname | dev.comitium.com; reconcile legacy loc.comitium.com | Select for future deployment |
| Database / role | comitium app role; built-in postgres administrator and owner | Preserve the same separation; keep the operator-set postgres password outside project and Compose inputs |
| Public development ports | 127.0.0.1:80 and 127.0.0.1:443 | Define for selected target |
| Postico | Configurable loopback port; propose 5433 if reference stack owns 5432 | SSH to remote loopback only |

Development and production run on separate hosts, so both use the site's canonical
project, database and volume names without an environment suffix. Give disposable
same-host rehearsals explicit temporary names; do not carry those names into the
deployed configuration. Comitium's project name produces `comitium-app-1`,
`comitium-assets-1`, `comitium-db-1` and `comitium-proxy-1` where those services are
present. Run one site stack at a time when ports 80/443 conflict. Do not reuse
reference project names, backup directories, certificates, or routes.

## 3. Citizen and configuration migration

1. Create a migration branch in the local checkout after reviewing its worktree.
   Preserve the existing ignored package-lock.json from the source; do not regenerate
   the entire dependency tree from unconstrained ranges.
2. Use `git+https://github.com/jaysylvester/citizen.git#c6610ace80046f294ac85d358a75fd6f3880f6fd`
   and track the lockfile. The package declaration and lock entry both name the exact
   reviewed commit so an ordinary install cannot advance with the `2.0` branch.
   Fetch and inspect that framework source and its migration guide. Run its full
   suite under Node 22 and Node 24 at the exact commit consumed by Comitium.
   Reference test results do not count as Comitium verification. Record any newer
   commit deliberately selected and tested; do not refresh during ordinary deploys.
3. Audit all Citizen APIs: helper/toolbox lifecycle, cache get/set/clear/exists,
   controller chaining and route descriptors, hooks, sessions/cookies, multipart
   uploads, logging, template settings, and proxy request metadata. Preserve actual
   app/helpers modules. Do not blindly rename every app.helpers reference to the
   reference site's app.toolbox; determine which runtime services need migration.
4. Commit a project-root citizen.config.js default-exporting typed nonsecret config.
   Preserve the application namespace `comitium`; there is no need to rename every
   controller/view consumer. Preserve existing pool limits, timezone parsing, slug
   setup, bcrypt, markdown, and static resources.
5. Consolidate start-dev.js behavior into app/start.js using resolved Citizen mode.
   Docker always executes Node directly. Remove/retire the alternate entrypoint
   only after the shared development logger is verified. Never pass a citizen
   member to app.start(): legacy start-dev.js currently does this.
6. Citizen loads project-root .env before citizen.config.js at import time. Dev
   mounts .env read-only to app only. Production supplies an explicit allowlist and
   password files. Secrets must stay out of app.config, views, images, and logs.
7. Archive legacy app/config/comitium.json outside the active local checkout before
   Citizen 2 startup/build; preserve the VM's copy. Remove obsolete ignore rules for
   active app/config once migrated. Do not copy source credentials into documentation.

| Source configuration | Target decision |
| --- | --- |
| host | Retire legacy host selector; use NODE_ENV |
| citizen.http | hostname empty string, port 8080; proxy controls host exposure |
| citizen.templateEngine | Preserve pug |
| citizen.layout.controller | Preserve +_layout |
| citizen.sessions.enabled | Preserve true; verify session hooks and authentication |
| citizen.https.secureCookies | Map against exact Citizen 2 API; verify Secure cookies through Nginx HTTPS |
| comitium.db | Preserve nonsecret fields in config.comitium.db; set host db, port 5432; database/user from deployment inputs |
| comitium.db.password | Dev DB_PASSWORD; production DB_PASSWORD_FILE, added only when constructing Pool |
| comitium.mail | Preserve nonsecret transport/auth identity in config.comitium.mail |
| comitium.mail.auth.pass | Dev logging sends no mail; production MAIL_AUTH_PASS_FILE, added only to transport |
| comitium.mode | Preserve status, moderatorBypass, message; distinct from Citizen runtime mode |
| comitium.site, basePath, baseUrl, staticAssetUrl | Preserve meaning; review values for each deployment to prevent wrong-origin links/mail |
| comitium.email, reportEmail, copy, userActivation | Preserve structure and generic behavior; replace deployment-specific Original Trilogy intro/footer copy with neutral Comitium defaults |
| comitium.themes | Preserve both themes; dark CSS/images and shared light JS |
| comitium.directories | Audit consumers; replace host-only paths with container paths where needed |

Keep CORS unset unless an actual cross-origin consumer is inventoried. Verify the
selected Citizen implementation's default cross-origin rejection and same-origin
form/BrowserSync behavior. Test staticAssetUrl and absolute mail links explicitly.
Set Citizen development watcher polling to 500 ms. Gulp rebuilds only theme assets,
and also watches app controllers, models, views, and helpers to notify BrowserSync
after Citizen reloads those modules.
Log errors with the target API's content field; explicitly verify development mail
actually creates readable logs/email.log (the reference uses toFile: true).

## 4. Docker, assets, and mutable files

Create Dockerfile, .dockerignore, compose.yaml, compose.dev.yaml, and later
compose.production.yaml. Reuse Node 24 Debian slim stage structure and npm ci;
prune dev dependencies for production. Deploy direct exec-form node app/start.js
with init: true and fixed non-root UID/GID 10001. Install GraphicsMagick in runtime,
not merely in a disposable build stage. Verify gm identify/crop/resize on a fixture.

Preserve image layout /site/app, /site/web, /site/node_modules, /site/logs.
App startup requires app/resources/images/default-avatar.jpg and logo.svg.
Required committed theme bundles:

- web/themes/comitium-dark/min/site.css
- web/themes/comitium-light/min/site.css
- web/themes/comitium-light/min/site.js

The reference image copies committed assets rather than building them. Retain that
policy unless separately reviewed. Keep Comitium's existing theme-aware cache-buster
in app/controllers/routes/_head.js; verify its Citizen cache API calls. Do not add
web/min requirements or the reference's startup-level cacheBuster.

Retain committed SCSS sources and sourcemaps in the production web image for browser
debugging. They contain no project secrets or private runtime data, add less than half
a megabyte here, and normal page loads do not request them. Reconsider this only if a
future consumer has an explicit source-disclosure requirement.

Development binds app/, web/, citizen.config.js, and logs/ without masking image
node_modules. Only app gets .env. Assets gets public BrowserSync origin and polling
values, never passwords/certificates. Copy .browserslistrc and ESLint configuration
into the development image. Return each Gulp transform stream and poll every watch.
Update the Pug BrowserSync snippet to same-origin /browser-sync/; Nginx proxies it
to assets:3000 with WebSocket upgrade. No host Node or exposed BrowserSync port.

Avatars are runtime data, currently ignored by Git. Exclude web/avatars contents
from app and proxy image build contexts; create mount points explicitly. Development
uses the host web/avatars directory, writable by app and read-only to proxy.
Production uses one persistent avatar volume mounted at /site/web/avatars in app
and /usr/share/nginx/html/avatars in proxy (read-only there). Seed it from the verified
source archive before startup and set app-writable ownership. Keep /tmp writable
for multipart processing. Verify new account activation and uploaded avatars are
immediately served through Nginx and survive independent app and proxy recreation.

Keep PostgreSQL and logs persistent. Production restart: unless-stopped replaces
only inventoried process crash recovery; do not assume it replaces other supervision.
Use a TCP db pg_isready check for app startup ordering so PostgreSQL's temporary
first-boot Unix-socket server cannot report ready before initialization finishes. Use
explicit HTTP smoke tests for acceptance and no continuous synthetic app/proxy probes
without a concrete consumer. Nginx resolves variable app/assets upstreams through
Docker's embedded DNS, so those containers can be recreated independently.

## 5. Database, configuration, and avatar transfer

Preparation exports are preliminary until taken from a verified authoritative host
and coordinated with source writes. See inventory/handoff for actual export state.
Never copy the PostgreSQL physical data directory across major versions.

PostgreSQL 13 is unsupported as of this preparation date; use a logical migration.
Propose postgres:17-bookworm to reuse the reference's tested image layout, subject
to a Comitium restore rehearsal. PostgreSQL 17 remains supported per the
[official version policy](https://www.postgresql.org/support/versioning/).
Do not switch image majors without reviewing their initialization/mount contracts.

Before creating the final volume, capture actual server version, database size,
encoding, collation, ctype, timezone, extensions, schemas, role login/superuser
attributes, owners, and grants. Decide administrator versus application role
explicitly: POSTGRES_USER creates a bootstrap superuser. Source inspection confirms
comitium is a non-superuser login and postgres is a separate administrator. Preserve
that separation: initialize the built-in postgres administrator, keep the existing
comitium username/password for the app, and make postgres own the database and restored
objects. Grant comitium only schema usage, table SELECT/INSERT/UPDATE/DELETE, and the
sequence access needed by inserts. Do not initialize POSTGRES_USER=comitium as in the
original reference implementation. Keep administrator credentials out of tracked or
environment files and out of app/assets/proxy; the user enters the development
postgres password directly for first initialization and Postico.
Source locale is UTF8/en_US.UTF-8 and timezone US/Eastern; rehearse these rather than
reference UTC. Rebuild and verify explicit least-privilege grants when using
--no-owner/--no-privileges dumps; those flags do not migrate role policy.

Create a mode-0700 directory outside the checkout and mode-0600 files for:

- custom-format pg_dump, archive listing, source schema and aggregate evidence;
- original JSON, original ignored lockfile, and effective Nginx capture;
- web/avatars archive plus per-file SHA-256 manifest;
- checksums and export metadata, without printing secrets or user rows.

Use a consistent read-only snapshot for database dump/comparison evidence where
practical. For final development cutover, stop source application writers through
the inventoried service command, freeze avatar writes, and capture database and
avatars from that same window. A preliminary file archive plus a later live DB dump
is not automatically a consistent pair. Preserve original services for rollback.

The agent retrieves VM inputs into a private Mac directory and verifies checksums
before extraction/use. Connection details and prepared export locations are in the
local handoff. Source temporary storage is not a durable backup. Never commit
archives or credentials, or copy VM TLS keys or mkcert CA private keys into images.

Restore to a disposable target-major database first. Use pg_restore with
--exit-on-error --single-transaction and a reviewed ownership/grant strategy.
Compare every source user table's count, sequence states, schema, extensions and
representative joins, including users/groups, discussions/permissions, topics/posts,
subscriptions/invitations, activation/password-reset state, and moderation history.
Store full evidence privately; document sanitized pass/fail results in Git.

Only initialize the final development volume after locale/role/restore acceptance.
Check resource collisions and target emptiness before any restore. Readiness must
wait successfully, and any failed check/restore must stop startup. Existing volumes
must never be silently reinitialized. Run ANALYZE after restore.

## 6. Local implementation sequence and acceptance

1. Read inventory/handoff, inspect the local clone, create a migration branch,
   and confirm Docker Desktop and available host ports.
2. Connect to the VM using the local connection shortcuts, retrieve and verify
   prepared inputs, and obtain any missing source inventory or exports directly.
   Record the source start command and baseline forum behavior before changing code.
3. Inspect/test exact Citizen source, update lockfile intentionally, migrate config
   and shared entrypoint, then add images/Compose and GraphicsMagick/avatar mounts.
4. Run npm ci, appropriate lint and framework tests. Build both image targets;
   inspect secret exclusion, non-root writes, and committed assets/resources.
5. Rehearse database and avatar restore in isolated resources; compare source data.
6. Generate mkcert leaf cert for dev.comitium.com, localhost, 127.0.0.1 and ::1.
   Trust the Mac CA, reconcile loc hostname use, and point chosen hostname to loopback.
   Nginx alone owns development TLS. Verify HTTPS without insecure curl/browser bypass.
7. Start through attached scripts/dev start; run checks from a second terminal.
   Ctrl+C stops retained containers. stop retains; destroy removes containers/network
   but preserves all named data volumes. logs follows retained history. Parameterize
   reference certificate, lifecycle, backup, restore, and smoke scripts.
8. Complete the cases below, final coordinated source export/restore if required,
   and record development acceptance before any Phase 2 work or VM retirement.

Required forum acceptance using disposable development accounts/data:

- Public index/discussions/topic/member/content routes, redirects and 404 behavior.
- Both CSS themes, shared JS, images, theme switching and cache-buster refresh.
- Registration, activation, default-avatar creation, sign-in/out, persistent cookies,
  session refresh after permission changes, and password reset/reactivation.
- Topic/post creation, reply/edit, subscriptions and representative moderation actions.
- Private-topic visibility/invitations and guest/member/moderator access boundaries.
- Avatar multipart upload, crop/resize, invalid-file handling, proxy body-size behavior,
  updated avatar display and persistence after container recreation.
- All exercised development mail is logged without sending; production mail paths
  remain isolated until production acceptance. Check message contents without exposing
  credentials or personal data in tracked evidence.
- Correct client IP/HTTPS/host metadata through proxy, including banned-IP handling,
  absolute links and Secure cookies; same-origin requests and expected CORS behavior.
- CSS/JS edits rebuild; controller/view/helper edits trigger polling reload; BrowserSync
  stays on trusted origin. Editor can read logs without volume extraction.
- Postico loopback connection, db/app restart, stop/start and destroy/start persistence.
- Real logical backup checksum and disposable restore drill. Verify avatar recovery
  separately and document whether a DB-only restore requires its matching avatar set.

Do not count a pg_restore --list result as a successful restore. Do not treat
reference tests, curl-only checks, or repository builds as browser/operator acceptance.
Record test dates, actual commands/results and remaining manual checks in the migration record.

## 7. Production planning after development acceptance

Comitium has no current production deployment. Prepare reusable production artifacts
and a provisional runbook; keep target-dependent steps explicitly pending. A future
first deployment must decide whether to initialize a clean database or import a
reviewed dataset. Do not assume the development forum data should be published.

When a target is selected, inventory host/provider, all co-hosted workloads, OS/architecture,
application command/supervisor, Nginx effective config, PostgreSQL metadata and roles,
mutable files, certificates/renewal, SSH/firewall, deployed branch and current backup.
Record which items are new provisioning decisions versus existing host state.
Use [current Docker Debian requirements](https://docs.docker.com/engine/install/debian/)
if Debian applies; the source VM OS does not establish the production OS.

Finalize a concrete reviewed runbook for the selected host, including:

- production image/Compose, app environment allowlist and separate DB/mail password
  secret files; literal secret source variable names as in the reference;
- production static routes/headers/upload limits and read-only avatar volume;
- certificate preservation/renewal and reload hook appropriate to the current issuer;
- protected off-host database, avatars, config and required host recovery exports;
- a write freeze, verified final coordinated dump/avatar capture, transactional restore,
  focused forum acceptance, crash recovery and reboot checks;
- exact deployment branch/user/paths and app recreation without DB recreation, with
  live Docker DNS refresh verified for the proxy;
- explicit approval for any destructive host rebuild, supported by the actual inventory.

For a first deployment, define rollback to the pre-deployment host state and preserve
any newly created data. For migration of an existing deployment, including Original
Trilogy under its own plan, the following cutover requirements apply.
Rollback must name the authoritative recovery point and tolerated data loss.
Keep public writes disabled through initial cutover acceptance. Before reopening,
record the rollback cutoff. Once new posts/accounts/avatars can be written, an old
snapshot alone is not a lossless rollback: stop writes, preserve current DB and avatar
state, and review recovery/compatibility or explicitly accept the loss before restoring.
Do not apply the reference site's whole-Droplet rollback blindly to a forum.

## 8. Completion artifacts

Commit implementation and sanitized docs only after local review. Required artifacts:
Dockerfile/.dockerignore, common/dev and later production Compose, Nginx configs,
citizen.config.js/.env.example, tracked lockfile, adapted lifecycle/certificate/
backup/restore/smoke scripts, and README with tested Mac setup and daily commands.
Keep Linux/Windows notes labeled untested unless exercised. Record Citizen commit,
framework tests, database/roles/locale comparisons, avatar verification, app/browser
acceptance, source retirement dependencies and future production readiness separately.
Development completion does not require a live production deployment. Mark production
artifacts as unvalidated until exercised against their eventual target; Original
Trilogy must record its own production acceptance in its own migration record.

The VM is retired only after all its workloads and recovery inputs are accounted for.
