# Local implementation handoff

VM preparation date: 2026-09-12. Continue on the Mac with Docker Desktop.

This is the historical pre-implementation handoff. Development implementation and
automated acceptance completed on 2026-09-12; see
[the implementation addendum](docker-implementation-addendum.md) for the resulting
system, issues encountered, and remaining operator checks. The steps below preserve
the original starting state for audit and reuse during the Original Trilogy migration.

Read [the Comitium plan](../plans/docker-migration.md) and
[VM inventory](docker-vm-inventory.md). At the time of this handoff, application
source, dependencies, legacy configuration and running services were unchanged.

Comitium is development-only today; no production deployment exists. Retain planning
for its likely future production deployment and adaptable patterns for the separate
/Users/jay/Projects/originaltrilogy migration, which will require production deployment.
Comitium development acceptance does not depend on deploying it to production.

## Starting point

The user clones the repository containing these migration documents on the Mac.
From that checkout, the agent connects to the VM using the user's local connection
shortcuts and obtains everything else needed for the migration. No manual file
transfer or advance export setup is required from the user.

## Retrieve migration inputs from the VM

1. Connect using the existing local shortcut. Source checkout: /var/www/comitium.
   Recorded fallback endpoint: comitium@192.168.64.3, port 22 (the VM address may change).
   Recorded ED25519 fingerprint:
   `SHA256:2kdNbnpQAX8gCxEiIcJDfLQRrlPQvmp7fXwV9fqWrRI`.
2. Inspect the source checkout and existing preparation exports. Retrieve the private
   /tmp/comitium-migration-prep-20260912.tar bundle and its .sha256 file into a private
   Mac directory outside the checkout, such as ~/Documents/comitium-docker-migration-dev.
3. Verify the bundle checksum before extraction, then verify the extracted SHA256SUMS.
   Keep directories mode 0700 and files mode 0600. Read export-status.json to establish
   what was captured and which checks remain pending.
4. Obtain any missing or newer inputs directly from the VM: configuration, ignored
   lockfile, database, avatars, effective Nginx configuration, runtime details and
   baseline behavior. Reuse valid prepared exports; regenerate missing, corrupt or
   stale exports on the VM and retrieve them. Follow the plan's consistency requirements
   for the final database/avatar capture.
5. Compare the local and source revisions and preserve existing work. The preparation
   source revision was a02aa2f470d2b3d773dfc4e27a2b4160ab2e4a1c; subsequent documentation
   commits are expected.

The agent performs connection, retrieval and verification as part of implementation.
Keep credentials and forum data outside Git and chat output. Source /tmp storage is
temporary, so retrieve available exports early. See the inventory for their contents.

## Resume implementation

- Create/reuse a reviewed migration branch. Compare the preserved ignored source
  lockfile with any existing local lockfile before installing it as package-lock.json.
- Reference project source is available on GitHub at commit
  5712033c441f9063bca4af78bdf69184f3637aaa; the local reference checkout is optional.
- Obtain missing effective VM Nginx capture with interactive sudo on the VM. The
  preparation attempt had no sudo password and only captured readable source files.
- Verify actual source app start command/Node version and capture baseline forum
  behavior. Keep development mail in logging mode.
- Inspect and test the precise Citizen 2 source. Implement typed config preserving
  comitium, consolidate entrypoints, retain Pug/sessions/helpers/theme cache busting.
- Adapt Docker and lifecycle patterns, add GraphicsMagick and persistent shared
  avatars, and protect secrets/build contexts. Use comitium-specific resources.
- Rehearse target database and avatar restoration in disposable resources before
  creating final volumes. Compare protected source metadata/counts/sequences/grants.
  Preserve US/Eastern timezone, en_US.UTF-8 locale and the non-superuser comitium
  login with a separate postgres administrator; do not copy the reference role model.
- Verify Docker Desktop mounts/permissions, mkcert trust, hostnames, BrowserSync,
  both themes and the full forum acceptance list in the plan.
- Capture a final coordinated DB/avatar export if source writes have continued.
  Record Phase 1 acceptance before production work or VM retirement.

## Suggested opening message

> Implement Phase 1 of docs/plans/docker-migration.md. Read the VM inventory and local
> handoff, connect to the VM using my local connection shortcuts, and retrieve everything
> needed beyond this initial repo clone. Docker Desktop is installed here. Complete
> development implementation and acceptance, then prepare future production artifacts
> and planning. Comitium has no current production deployment. Keep the patterns
> adaptable for the separate Original Trilogy migration, which requires production.
