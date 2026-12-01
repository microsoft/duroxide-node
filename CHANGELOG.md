# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Add owned, metadata-only `RuntimeStopObserver` through `Runtime.stopObserver()`.
  Retained stop/fault state supports independent AbortSignal waits, terminal
  local close, and final-state delivery before source end. Observation does not
  retain worker callbacks, keep Node alive by itself, or change shutdown
  ownership, deadlines, and application policy.

### Changed

- The next minor release (0.4.0) requires Node.js 22 or newer for `duroxide`
  and its native platform packages. Upgrade from Node.js 18 or 20 before
  installing 0.4.0. The requirement for 0.3.0 is unchanged.
- Require published Duroxide 0.2.1 for native lifecycle support and retain
  `duroxide-pg` 0.2.0. Both dependencies resolve from crates.io.
- Document named user-cleanup containment in core 0.2.1:
  actual outer outcomes and valid finalized decisions survive eligible late
  failure, with per-incident native tracing instead of false `Faulted` state.
  Core and delegated lifecycle failures remain fatal. No JavaScript API,
  callback-lifetime barrier or shutdown budget changes;
  SDK-invoked unregistered Promises can still outlive native cleanup.
- Use fallible core startup and bounded shutdown waits while preserving `Promise<void>`.
  Total waiting is the supplied grace plus five seconds.
  Omitted grace is one second. Idle workers can finish early.
  Invalid durations fail before ownership changes, including for no-work and repeated calls.
  Repeated calls retain the original operation, errors, and deadlines.
  They do not report success merely because the wrapper transferred its core.
  Registry and preparation failures become ordinary retained startup errors.
  Registration policy does not change.
- Pre-start shutdown is terminal.
  Start and registration calls fail after activation or stop.
  Post-stop metrics remain unavailable.
  Proven cleanup permits release of obsolete callback and core holders on the JavaScript thread.
  The terminal result and deadlines remain available.
- Timeouts require application- or supervisor-owned process termination while cleanup remains owned.
  Later proven cleanup does not remove that requirement.
  Finite grace does not guarantee bounded forced cleanup.
  This adapter does not add .NET's foreign-continuation barrier or own detached application work.
  Release requires a matching published core dependency.
  Do not distribute local development overrides.

### Fixed

- Report unsupported native stop states as observation errors, not healthy or
  faulted states. Unsupported shutdown outcomes retain cleanup ownership
  without claiming quiescence.

### Upgrade notes

- PostgreSQL migrations `0027` and `0028` require a fully drained upgrade:
  pause retention jobs and drain every provider user, including workers,
  clients, maintenance jobs and direct SQL callers. Start one new process
  to apply migrations before restarting traffic. Review retention cutoffs,
  migration lock windows and rollback compatibility in the
  [provider 0.2.0 upgrade instructions](https://github.com/microsoft/duroxide-pg/releases/tag/v0.2.0).
  Existing SDK constructors keep long polling disabled.

### Tests

- Add SQLite-only lifecycle coverage through the real wrapper.
  Cases include feature-gated provider and fault controls, repeated ordered races,
  isolated held-provider probes, and production-export checks.

## [0.3.0] - 2026-11-30

### Changed

- Update the bundled `duroxide` and `duroxide-pg` Rust dependencies to 0.2.0.

### Upgrading

- Schedule a maintenance window for PostgreSQL. Pause deletion and pruning
  jobs and fully drain all provider callers, including workers, clients,
  maintenance jobs, and direct SQL callers. Apply the migrations with one
  upgraded process before resuming traffic with upgraded callers. See the
  [provider upgrade notes](https://github.com/microsoft/duroxide-pg/blob/v0.2.0/CHANGELOG.md#upgrading).
- Older provider binaries reject migration `0029` at startup. Reinstalling
  the previous npm package does not undo the database migrations. Review
  SQLite migration and rollback compatibility separately.

## [0.2.4] - 2026-10-27

### Changed

- Require `duroxide-pg` 0.1.38. PostgreSQL connections apply migration `0026`,
  which replaces the renewal and acknowledge procedures and adds a unique
  index on `instance_locks(lock_token)`. The index is not built concurrently;
  it blocks writes to that table while it builds. Check database upgrade and
  rollback compatibility before deployment. An older native build can reject
  a database with a migration it does not know.

### Fixed

- Adopt the provider's [lock-safety fix](https://github.com/microsoft/duroxide-pg/pull/44).
  It fixes deadlocks between renewal and fetch, acknowledge or abandon, prevents
  renewal from reviving an expired lease or shortening a live one, and rejects
  acknowledge after another worker has taken over. Renewal retries transient
  errors. There is no JavaScript API change.

## [0.2.3] - 2026-10-21

### Changed

- **CI runs on patched Node.js** — build, test and pack use Node.js `24.22.1`; the
  platform smoke tests use `22.23.4`. Both are the October 2026 security releases.
  CI used Node.js 20 before, which is end-of-life and gets no security fixes.
  The packages are built by that CI. There is no API or runtime change from 0.2.2.

## [0.2.2] - 2026-10-21

### Changed

- **Bumped `duroxide-pg` dependency** — `0.1.36` → `0.1.37`.

## [0.2.1] - 2026-10-12

### Changed

- **Bumped `duroxide` dependency** — `0.1.30` → `0.1.32` (race fixes and shutdown, below).
  `0.1.31` was reserved and never published.
- **Bumped `duroxide-pg` dependency** — `0.1.35` → `0.1.36`. Under heavy load, an orchestration
  fetched from PostgreSQL could come with a lock that had already expired. Every ack then failed
  with `Invalid lock token`, and the message was retried for as long as the load lasted. The lock
  now starts when the instance is claimed (migration `0025`). An SDK version built with
  `duroxide-pg` 0.1.35 refuses a database that has this migration.
- **`runtime.shutdown(timeoutMs)` returns as soon as the runtime stops.** `timeoutMs` (default
  1000) is now the longest it waits for in-flight work before cancelling the rest, not a fixed
  delay. Shutdown also stops every task the runtime started, so no poller keeps a database
  connection open after it returns.
- **A signal sent to a dropped `waitForEvent` is discarded.** When a `waitForEvent` loses a
  `ctx.race()`, a signal already given to it is no longer handed to a later wait for the same
  event. The later wait receives the next signal. Before, it could receive the stale value, fail
  replay, or wait forever.
- **A duplicate start does not change a running instance.** `client.startOrchestration()` for
  an instance that already has history is ignored; it can no longer replace the instance's
  orchestration name, version or input. A sub-orchestration whose instance id collides with a
  running instance now fails its parent, as it already did for a finished one.

### Fixed

- **A queue read that loses a race takes no message.** A drain loop that races
  `ctx.dequeueEvent()` against a short timer could fail with
  `nondeterministic: history schedule but no emitted action`, skip a message, or read one twice
  when the timer won and a message arrived in the same batch. A dropped read is now cancelled
  where it is dropped, so replay picks the same winners as the first run.
- **`continueAsNew` carries exactly the unread messages.** A dropped or still-pending read
  counted as a consumer, so a message could be lost at continue-as-new. The runtime now carries
  every message that no read returned (at most 100, as before).
- **Inputs that arrive while an instance continues as new are kept.** Queue messages, signals
  and cancellation requests that arrived between two executions could be deleted. They now go to
  the next execution.
- **`ctx.getKvAllKeys()` and `ctx.pruneKvValuesUpdatedBefore()` use key order.** Replay could
  fail with `nondeterministic: kv clear mismatch` after a prune.

The queue, signal and continue-as-new changes apply to executions started by `duroxide` 0.1.32
or later. An execution started by an older runtime keeps the old behaviour until it completes or
continues as new. See the `duroxide` migration guide for details and rolling upgrades.

### Added

- `__tests__/races.test.js` — drain loops that race `ctx.dequeueEvent()` against a timer: every
  message arrives once and in order, also across `continueAsNew`.
- `__tests__/kv_store.test.js` — KV keys are listed and pruned in key order, and a replayed prune
  matches.

## [0.2.0] - 2026-10-04

### Changed

- **Breaking: `ctx.race()` and `ctx.raceTyped()` throw when the winner failed (#9).** Before,
  a winning activity or sub-orchestration that failed came back like a success:
  `{ index, value }`, with the error text in `value`. Nothing marked it as an error. Now the
  `yield` throws the same error as yielding that task on its own: same type, same message.
  If the orchestration does not catch it, the orchestration fails.
  - Winners that succeeded, timers, events and dequeued messages return `{ index, value }` as
    before.
  - Code that read the error text from `value` must catch the error instead.
  - A race over a task type that `race()` does not support now throws
    `unsupported task in select`. Before, it returned that text as the value.
  - Instances in flight: if a history already holds a race won by a failed task, the replay
    now throws at that race. If the code then takes a different path than the first run did,
    the instance fails. Upgrade when no such instance is running.

### Added

- **`workerLockRenewalBufferMs`, `sessionLockTimeoutMs`, `sessionLockRenewalBufferMs` runtime
  options** — map to `worker_lock_renewal_buffer`, `session_lock_timeout` and
  `session_lock_renewal_buffer` of the Rust runtime. With these, every lock timeout and
  renewal buffer of the runtime can be set from JavaScript.
- `__tests__/lock_options.test.js` — checks that every lock option reaches the runtime, from
  the renewal intervals the runtime logs.

## [0.1.30] - 2026-10-03

### Fixed

- **Replays of the same instance no longer share a native context.** The synchronous
  context calls (`ctx.setValue` / `ctx.getValue` and the other KV calls,
  `ctx.setCustomStatus` / `ctx.getCustomStatus`, and `ctx.trace*`) found the Rust
  `OrchestrationContext` by instance ID. Two replays of one instance can be alive in the
  same process: a replay that lost its orchestration lock (for example after the process
  stalled for longer than the lock timeout) keeps running until its commit is rejected,
  and another dispatcher slot can fetch the instance again. Calls from one replay then
  reached the other. The replay that held the lock could commit events it never
  produced, and the next replay failed with `nondeterministic: kv set mismatch` or
  `nondeterministic: schedule mismatch`. The context is now looked up by a token that is
  new for every invocation, the same way activity contexts already work.
- **`ctx.isCancelled()` no longer goes back to `false`.** After it cancels an activity the
  runtime waits for the cancellation grace period (10 s) and then drops its side of the
  invocation. The JS activity function keeps running, and from that moment `isCancelled()`
  answered `false` again. An activity that checked late never saw the cancellation. A
  cancelled activity now reads `true` for as long as it runs.

### Changed

- **Bumped `duroxide-pg` dependency** — `0.1.34` → `0.1.35`.

### Added

- **`orchestratorLockTimeoutMs`, `orchestratorLockRenewalBufferMs`, `maxAttempts` runtime
  options** — map to `orchestrator_lock_timeout`, `orchestrator_lock_renewal_buffer` and
  `max_attempts` of the Rust runtime (#11).
- `__tests__/replay_isolation.test.js` — regression tests that stop the process in the
  middle of a replay for longer than the orchestration lock timeout (POSIX only).

## [0.1.29] - 2026-09-03

### Changed

- No code changes. This release is for CI/CD testing only.

## [0.1.28] - 2026-07-29

### Changed

- **Bumped `duroxide` dependency** — `0.1.29` → `0.1.30`.

## [0.1.27] - 2026-05-25

### Changed

- **Bumped `duroxide-pg` dependency** — `0.1.33` → `0.1.34` while keeping
  `duroxide` at `0.1.29`.
- **PostgreSQL provider initialization compatibility** — native bindings now
  construct `ProviderConfig::url(...)` / `ProviderConfig::entra(...)` and call
  the single-argument `PostgresProvider::new_with_config(config)` API introduced
  by `duroxide-pg 0.1.34`. No JavaScript API changes.

## [0.1.26] - 2026-05-13

### Fixed

- **Entra HTTPS token acquisition** — picks up the upstream native-TLS fix in
  `duroxide-pg 0.1.33` ([microsoft/duroxide-pg#8]). Released `duroxide-pg 0.1.32`
  pulled `reqwest` transitively without a TLS connector compiled in, which
  caused every HTTPS call (including AAD token acquisition for
  `connectWithEntra` / `connectWithSchemaAndEntra`) to fail with
  `error sending request` / `invalid URL, scheme is not http`. No public API
  changes.

### Changed

- **Bumped `duroxide-pg` dependency** — `0.1.32` → `0.1.33`.

[microsoft/duroxide-pg#8]: https://github.com/microsoft/duroxide-pg/pull/8

## [0.1.25] - 2026-05-09

### Added

- **Microsoft Entra ID authentication** — `PostgresProvider.connectWithEntra(host, port, database, user, options?)` and `PostgresProvider.connectWithSchemaAndEntra(host, port, database, user, schema, options?)` connect to Azure Database for PostgreSQL Flexible Server via Entra access tokens. Credentials are resolved via the default chain (WorkloadIdentityCredential → ManagedIdentityCredential → DeveloperToolsCredential). A background task refreshes the token before expiry. All connections use `PgSslMode::VerifyFull`.
- **`PostgresEntraOptions` interface** — optional tunables: `audience`, `maxConnections`, `acquireTimeoutMs`, `refreshIntervalMs`. All fields default to sensible Azure public-cloud values.

### Changed

- **Bumped `duroxide` dependency** — `0.1.28` → `0.1.29`
- **Bumped `duroxide-pg` dependency** — `0.1.30` → `0.1.32`



### Added

- **Linux ARM64 GNU package** - Publish `duroxide-linux-arm64-gnu`
  for `aarch64-unknown-linux-gnu` and include it as an optional dependency so
  `linux/arm64` Node.js containers load the native binding.
- **Linux ARM64 CI smoke** - Build, pack, publish, and smoke-test Linux ARM64
  on `ubuntu-24.04-arm`.

## [0.1.23] - 2026-04-23

### Fixed

- **Windows packaging** — `index.js` was regenerated by `napi build` during
  the 0.1.22 release and lost the manual `require('duroxide-windows-x64')`
  patch from #13, falling back to the (non-existent) napi-default name
  `duroxide-win32-x64-msvc`. Re-apply the fix; 0.1.22 was never published
  because the cross-platform smoke test (windows-latest) caught it.

## [0.1.22] - 2026-04-23

### Changed

- **Bumped `duroxide` dependency** — `0.1.27` → `0.1.28` (drops transitive `ring` crate via SQLx native-tls upstream)
- **Bumped `duroxide-pg` dependency** — `0.1.29` → `0.1.30` (same `ring`-drop cascade)
- No source changes in the Node SDK; pure dependency uplift

> ⚠️ **Do not use 0.1.22** — npm publish was skipped due to a Windows
> packaging regression. Use 0.1.23 instead.

## [0.1.21] - 2026-04-17

### Fixed
- `npm install duroxide` now correctly pulls the `duroxide-windows-x64` optional
  dependency. In `0.1.20` the published `optionalDependencies` in the main
  package were rewritten by napi-rs's `prepublish` step back to the default
  `duroxide-win32-x64-msvc` name, which does not exist on npm post-rename, so
  Windows installs failed with `MODULE_NOT_FOUND`. Caught by the new
  post-publish registry smoke. CI now publishes the main package with
  `--ignore-scripts` to preserve our manifest exactly.

## [0.1.20] - 2026-04-17

### Fixed
- Windows dispatcher now resolves the correct platform subpackage (`duroxide-windows-x64`).
  Previously `require('duroxide-win32-x64-msvc')` in `index.js` threw `MODULE_NOT_FOUND`,
  making `duroxide@0.1.19` unusable on Windows ([microsoft/duroxide#13](https://github.com/microsoft/duroxide/issues/13)).

### Added
- Cross-platform packaging smoke tests in `ci/smoke/` that install from local tarballs on
  ubuntu, macos-14, macos-13, and windows-latest, plus post-publish registry smoke. Publish
  is gated on all-platform smoke success — partial platform releases are no longer possible.

## [0.1.19] - 2026-04-06

### Changed
- Bumped `duroxide-pg` from 0.1.28 to 0.1.29.
- Fixes migration race condition on concurrent startup ([microsoft/duroxide#10](https://github.com/microsoft/duroxide/issues/10)).
- Cached plan invalidation (`0A000`) now retryable.

## [0.1.18] - 2026-04-04

### Added
- `client.getOrchestrationStats(instanceId)` exposing per-instance `SystemStats` history/KV usage introspection.
- Node admin tests and TypeScript declarations for orchestration stats.

### Changed
- Bumped local validation deps to `duroxide` 0.1.27 and `duroxide-pg` 0.1.28.
- Updated exported KV limits to `MAX_KV_KEYS = 150` and `MAX_KV_VALUE_BYTES = 65536`.

## [0.1.17] - 2026-03-15

### Changed
- Bumped `duroxide` to 0.1.26, `duroxide-pg` to 0.1.27.
- KV delta table support: fixes read-modify-write replay poisoning by separating current-execution mutations from prior-execution snapshots.

### Added
- KV read-modify-write counter e2e test (`sample_kv_read_modify_write_counter`).

## [0.1.16] - 2026-03-14

### Changed
- Bumped `duroxide` from 0.1.24 to 0.1.25.
- Updated Rust bindings to call the renamed KV APIs (`set_kv_value`, `get_kv_value`, `clear_kv_value`, `clear_all_kv_values`, `get_kv_value_from_instance`, `wait_for_kv_value`).
- Raised exported `MAX_KV_KEYS` from 10 to 100.

### Added
- `ctx.getKvAllValues()`, `ctx.getKvAllKeys()`, `ctx.getKvLength()`, and `ctx.pruneKvValuesUpdatedBefore(cutoffMs)`.
- `client.getKvAllValues(instanceId)` for bulk KV reads.
- KV tests covering snapshot, pruning, and the updated key limit.

## [0.1.15] - 2026-03-13

- **KV store support:** Durable key-value store for per-instance state
  - `OrchestrationContext`: `setValue()`, `getValue()`, `clearValue()`, `clearAllValues()`
  - `Client`: `getValue()`, `waitForValue()`
  - Constants: `MAX_KV_KEYS`, `MAX_KV_VALUE_BYTES`
- Added KV e2e tests (`kv_store.test.js`)
- Bumped duroxide to 0.1.24, duroxide-pg to 0.1.25

## [0.1.14] - 2026-03-08

### Added
- 5 new e2e tests: heterogeneous workers pipeline, starvation-safe tagged activity fallback, dual runtime tag cooperation, nested error handling propagation, error recovery with logging.
- `MAX_WORKER_TAGS` (5) and `MAX_TAG_NAME_BYTES` (256) constants exported.

### Changed
- Bumped `duroxide` core from 0.1.22 to 0.1.23 (activity tag ack validation test).
- Bumped `duroxide-pg` from local path to published 0.1.24 (tag routing + migration fixes).

## [0.1.10] - 2026-02-28

### Added
- Typed APIs parity pass: typed scheduling/wait/event/dequeue variants and typed-path tests.
- Async block and advanced-feature parity suites integrated into default test scripts.

### Changed
- Unified schedule/whenAll/whenAny terminology across docs and examples.
- Refactored .NET/Java parity alignment and cross-SDK test consistency.


## [0.1.9] - 2026-02-21

### Added
- **`getCustomStatus()`** — read the current custom status value from within an orchestration. Returns the status string or `null` if none has been set. Reflects all `setCustomStatus`/`resetCustomStatus` calls, including across turn boundaries and continue-as-new.

### Changed
- Upgraded duroxide to 0.1.20, duroxide-pg to 0.1.22

## [0.1.7] - 2026-02-20

### Added
- **Custom Status API**: `ctx.setCustomStatus(status)` and `ctx.resetCustomStatus()` — set/clear custom status from orchestrations (fire-and-forget, no yield needed)
- **Custom Status on OrchestrationStatus**: `customStatus` and `customStatusVersion` fields on status objects returned by `getStatus()`, `waitForOrchestration()`, etc.
- **Custom Status Polling**: `client.waitForStatusChange(instanceId, lastSeenVersion, pollIntervalMs, timeoutMs)` — poll for custom status changes
- **Event Queue API (Context)**: `ctx.dequeueEvent(queueName)` — dequeue from a named FIFO mailbox (survives continue-as-new)
- **Event Queue API (Client)**: `client.enqueueEvent(instanceId, queueName, data)` — enqueue to an instance's event queue
- **Retry with Session**: `ctx.scheduleActivityWithRetryOnSession(name, input, retry, sessionId)` — retry with session affinity
- `scheduleActivityWithRetry` now respects `sessionId` when present
- EventKind support for `QueueSubscribed`, `QueueEventDelivered`, `QueueSubscriptionCancelled`

### Changed
- Upgraded duroxide to 0.1.19, duroxide-pg to 0.1.21

### Deprecated
- `client.raiseEvent()` for persistent messaging — use `client.enqueueEvent()` instead
- `ctx.waitForEvent()` for persistent subscriptions — use `ctx.dequeueEvent()` instead

## [0.1.5] - 2026-02-13

### Added
- `initTracing({ logFile, logLevel?, logFormat? })` — install a file-based tracing subscriber before `runtime.start()`. Uses first-writer-wins (`try_init`) so the runtime's built-in subscriber silently no-ops if one is already installed. Supports `"json"`, `"pretty"`, and `"compact"` (default) log formats.
- 3 new tests for `initTracing`: export check, file write, invalid path error

## [0.1.3] - 2026-02-12

### Added
- `data` field on history events (`readExecutionHistory`) — exposes activity results, inputs, errors, timer fire times, and all event-specific content as JSON strings
- Management API section in README with usage examples
- New test: `includes data field with event-specific content`

## [0.1.2] - 2026-02-10

### Added
- `ctx.getClient()` on ActivityContext — activities can now start orchestrations, raise events, etc.
- `runtime.metricsSnapshot()` — get runtime metric counters (orchestration starts/completions, activity results, provider errors)
- Observability options on RuntimeOptions: `logLevel`, `logFormat`, `serviceName`, `serviceVersion`
- 2 new e2e tests: activity getClient, metrics snapshot

## [0.1.1] - 2026-02-10

### Fixed
- README doc links now use absolute GitHub URLs so they work on npmjs.com

## [0.1.0] - 2026-02-10

### Added

- **Core SDK** — Node.js wrapper around the Rust duroxide runtime via napi-rs
  - Generator-based orchestrations (`function*` + `yield`) for deterministic replay
  - Async activities (`async function` + `await`) for side effects
  - Structured tracing delegated to Rust (auto-suppressed during replay)

- **Orchestration Context API**
  - `scheduleActivity()`, `scheduleActivityWithRetry()` — activity scheduling with optional retry policies
  - `scheduleTimer()` — durable delays that survive restarts
  - `waitForEvent()` — pause for external signals
  - `scheduleSubOrchestration()`, `scheduleSubOrchestrationWithId()` — child workflows
  - `startOrchestration()` — fire-and-forget orchestration launches
  - `all()` — parallel fan-out/fan-in supporting all task types (activities, timers, waits, sub-orchestrations)
  - `race()` — first-to-complete between 2 tasks, supporting all task types
  - `utcNow()`, `newGuid()` — deterministic values for replay safety
  - `continueAsNew()` — restart orchestrations with fresh history
  - Nested `all()`/`race()` rejection with clear error messages

- **Activity Context API**
  - `isCancelled()` — cooperative cancellation (detects when orchestration no longer needs the result)
  - `traceInfo()`, `traceWarn()`, `traceError()`, `traceDebug()` — structured tracing with full metadata
  - Context fields: `instanceId`, `executionId`, `orchestrationName`, `activityName`, `workerId`

- **Runtime Options**
  - `orchestrationConcurrency`, `workerConcurrency`, `dispatcherPollInterval`
  - `workerLockTimeoutMs` — controls activity cancellation detection latency
  - `observability` — log level, service name, gauge polling interval

- **Client API**
  - `startOrchestration()`, `startOrchestrationVersioned()` — launch workflows
  - `waitForOrchestration()` — poll until completion with timeout
  - `raiseEvent()` — send external events to waiting orchestrations
  - `cancelInstance()` — cancel running orchestrations
  - `getOrchestrationStatus()` — query status without waiting
  - `deleteInstance()` — remove completed instances
  - `getSystemMetrics()`, `getQueueDepths()` — observability
  - `listAllInstances()` — admin listing

- **Storage Providers**
  - SQLite (`SqliteProvider`) — file-backed or in-memory, good for development/testing
  - PostgreSQL (`PostgresProvider`) — production multi-node deployments with schema isolation

- **Versioning** — `registerOrchestrationVersioned()` for safe rolling upgrades

- **50 tests** across 4 test suites
  - `e2e.test.js` — 23 PostgreSQL e2e tests + 1 SQLite smoketest
  - `races.test.js` — 7 tests for `ctx.all()` and `ctx.race()` with mixed task types + cooperative cancellation
  - `admin_api.test.js` — 14 admin/management API tests
  - `scenarios/toygres-node.test.js` — 6 scenario tests modeling real-world patterns
