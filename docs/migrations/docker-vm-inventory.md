# Comitium VM preparation inventory

Recorded 2026-09-12. This is a historical preparation snapshot, not Docker
acceptance. Follow-up results and unresolved operator checks are in the
[implementation addendum](docker-implementation-addendum.md). See also the
[implementation plan](../plans/docker-migration.md) and
[local handoff](docker-local-handoff.md).

## Repository and source runtime

| Item | Observed value |
| --- | --- |
| Checkout | /var/www/comitium |
| SSH endpoint | comitium@192.168.64.3:22; observed SSH_CONNECTION, may change with VM networking |
| Branch / revision | main / a02aa2f470d2b3d773dfc4e27a2b4160ab2e4a1c |
| Original worktree | No tracked changes; db-notes.txt, sign-up-notes.txt and docs/ untracked |
| OS / actual host architecture | Debian 11 Bullseye / aarch64 |
| Framework | Installed Citizen 1.0.1; package range ^1.0.0 |
| Node requirement | package.json >=16; actual application executable/version/start command still to verify |
| Entrypoints | app/start.js and app/start-dev.js; no package scripts |
| Database | Actual host PostgreSQL 13/main online on 5432, owner postgres |
| Server/client version | PostgreSQL 13.23 |
| Database size | 4,648,088,111 bytes at capture |
| Encoding / collation / ctype | UTF8 / en_US.UTF-8 / en_US.UTF-8 |
| Server timezone | US/Eastern; do not inherit reference UTC |
| Extensions | plpgsql 1.0 |
| Roles | comitium login is NOT superuser; postgres is the separate administrator |
| Source DB / login | comitium / comitium; local Unix socket read access verified |
| GraphicsMagick | Installed 1.4 snapshot-20210721 Q16 |
| Docker / Node in sandbox PATH | Neither present; do not infer host app is stopped from sandbox visibility |
| Nginx | Actual host master/workers observed running |

The initial sandbox pg_lsclusters reported down and its loopback listener was
unreachable. Outside-sandbox read-only checks confirmed the host cluster is online.
Do not restart services based on that sandbox result. No source services were
stopped/restarted and no application code/dependencies were changed for preparation.

Source lockfile is ignored and must be transferred separately. Relevant locked
versions: pg 8.13.1, gm 1.25.0, gulp 5.0.0, sass 1.83.4, gulp-sass 6.0.0.
Preserve existing lock entries when introducing Citizen's direct HTTPS dependency.

## Configuration and behavior

Active ignored file: app/config/comitium.json. A protected copy is in the export;
secrets and user data do not belong in this document.

- Citizen uses Pug, +_layout, enabled sessions, Secure-cookie setting, and loopback
  HTTP port 8080. app/start-dev.js passes a citizen mode override to app.start;
  this needs migration to the target configuration contract.
- comitium.baseUrl is https://dev.comitium.com/, basePath /, staticAssetUrl empty.
- comitium.db currently has no explicit host, port 5432 and max 100.
- comitium includes mode, directories, site, email/reportEmail, themes, copy,
  database/mail, and userActivation. Preserve that namespace and review each value.
- Host-only configured app directory is /var/www/comitium/app; uploads use /tmp.
- Both themes share comitium-light JS. Dark theme has its own CSS/images.
- _head.js supplies theme-specific file-stat cache busting via Citizen cache APIs.
- Default avatar and logo are loaded from app/resources/images at startup.
- Account activation writes an avatar after database updates. Avatar upload writes
  /tmp/comitium-avatar-<id>.jpg and uses GraphicsMagick to produce web/avatars/<id>.jpg.
- Session hooks consume proxy client IP, authenticate existing cookies and refresh
  group/theme state; these are essential acceptance cases beyond public page loads.
- Existing Gulp tasks signal done before their streams complete; adapt returned
  streams and watcher polling. Current BrowserSync Pug snippet directly uses :3000.

## Mutable files and Nginx

web/avatars contains 59,380 regular files (approximately 469 MiB allocated), ignored
by Git. The preliminary export verifies each archived file against a SHA-256 source
manifest. Total file content is 272,248,822 bytes. The archive is separate from the
database snapshot and must not be described as an atomic database/avatar backup.

Readable enabled Nginx source files: comitium.com (server_name dev.comitium.com),
loc.comitium.com, and default. Both Comitium blocks use root /var/www/comitium/web,
try_files fallback to app, HTTP-to-HTTPS redirects, 30-day static expiry and gzip.
The dev block sets Host and Forwarded with host/proto/client IP; the loc block also
has X-Forwarded variants. They reference different self-signed certificates.

An effective nginx -T capture was attempted with noninteractive sudo, but sudo
requires a password. The private nginx-effective.txt records this failed attempt;
it is NOT a valid effective configuration. Readable source configurations were
archived. Obtain the effective configuration on the actual VM before writing the
final proxy; reconcile dev versus loc hostname use and inventory body-size limits,
includes and all other served workloads. Do not migrate old TLS private keys.

## Preparation exports and verification

Protected directory: /tmp/comitium-migration-prep-20260912

- legacy-comitium.json: original ignored config, including secrets.
- source-package-lock.json: original ignored dependency lock.
- avatars.tar.gz and avatars-files.sha256: archived files and per-file hashes.
- nginx-source/: readable nginx.conf and enabled site configurations.
- comitium.dump and comitium.dump.list: logical custom-format source archive/list.
- database-inventory.txt: private database metadata, role/grant, table count and
  sequence comparisons captured with read-only queries.
- export-status.json and SHA256SUMS: exact capture/verification state and checksums.

Database export completed successfully at 2026-09-12T16:55:06Z; pg_restore --list
passed. The custom archive is approximately 1.6 GiB. Database dump and table counts
use one exported repeatable-read MVCC snapshot.
Sequences are not MVCC and source writes were not frozen. This is a preliminary
migration input; refresh coordinated database/avatar exports before final cutover
if the source has changed. Target-major restore and application/browser validation
must happen on the Mac. Listing a dump is not a restore test.

The adjacent .tar export bundle is private and includes credentials and forum data.
The local agent retrieves it via the SSH instructions in the handoff, verifies
checksums, and keeps it outside Git/public storage. The agent retrieves the bundle
into durable private Mac storage early in implementation because /tmp is temporary.

## Remaining source inventory and future production planning

- Exact application Node executable/version, working directory, startup/supervision
  command and owner; graceful source write-freeze and restart procedure.
- Effective Nginx config, local hostname actually used, external database login habits,
  and source baseline UI/mail/permission behavior.
- Mac SSH alias/authentication and any other VM workloads/retirement dependencies;
  observed VM SSH address is recorded in the handoff.
- User clarification: Comitium currently has no production deployment. Future
  production host, data initialization, certificates and deployment/recovery decisions
  remain to be planned; there is no existing production host to discover.
- Comitium is the core of /Users/jay/Projects/originaltrilogy, whose separate migration
  will require production deployment. Share adaptable patterns, but inventory and
  validate that project's production requirements in its own migration.

No production assumptions or acceptance records from jaysylvester.com were imported.
