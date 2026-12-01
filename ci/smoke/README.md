# Packaging smoke tests

Cross-platform smoke tests that exercise the **distributable** `duroxide` npm
package — not the source tree. Installs into a fresh temp dir, resolves the
napi-rs platform subpackage, runs a minimal SQLite-backed orchestration.

CI packs the tarballs on Node.js 24 and tests those same tarballs on Node.js
22, 24, and 26 for each supported OS and architecture.

Motivated by [microsoft/duroxide#13](https://github.com/microsoft/duroxide/issues/13):
the Windows platform subpackage was renamed from `duroxide-win32-x64-msvc` to
`duroxide-windows-x64` but `index.js` kept the old name, breaking every Windows
install. The in-repo `__tests__/` suite didn't catch it because napi-rs falls
back to the local `.node` binary when run from the repo.

## Files

| File                     | Purpose                                         |
|--------------------------|-------------------------------------------------|
| `smoke.mjs`              | Hello-world orchestration using `SqliteProvider`. |
| `native-provenance.cjs`  | Verify the actual Duroxide binding, installed platform identity, production exports and SHA-256. |
| `run-local.sh` / `.ps1`  | Install from local tarballs (pre-publish).      |
| `run-registry.sh` / `.ps1` | Install from npm registry (post-publish).     |

The launchers copy both the smoke script and its provenance helper.
Verification matches the loader's native class identities, not the first cached addon.
The installed smoke must resolve a declared Duroxide platform subpackage at the SDK's version.
That package must not expose lifecycle instrumentation.

## Parity

The smoke script MUST stay semantically in sync with the equivalent script in
the Python SDK (`sdks/duroxide-python/ci/smoke/smoke.py`). The duroxide-update-
manager agent owns keeping them in sync — see its instructions.
