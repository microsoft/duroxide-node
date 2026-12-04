# Packaging smoke tests

Cross-platform smoke tests that exercise the **distributable** `duroxide` npm
package — not the source tree. Installs into a fresh temp dir, resolves the
napi-rs platform subpackage, runs a minimal SQLite-backed orchestration.

CI packs the tarballs on Node.js 24 and tests those same tarballs on Node.js
22, 24, and 26 for each supported OS and architecture.
Floating smoke versions use `check-latest: true` to pick up current security
patches rather than an older runner-cached version.

Before uploading tarballs, `node ci/smoke/check-engines.js tarballs` checks the
packed `package.json` for the main package and all five platform packages built
by GitHub CI. It does not verify packages built by the internal release pipeline.
All six `engines.node` values must match and must explicitly be `>=22`; agreement
on a missing or outdated floor is rejected. Run the focused packaging and
loader tests without a native build or database:

```bash
node --test __tests__/package_engines.test.js __tests__/native_loader.test.js
```

Motivated by [microsoft/duroxide#13](https://github.com/microsoft/duroxide/issues/13):
the Windows platform subpackage was renamed from `duroxide-win32-x64-msvc` to
`duroxide-windows-x64` but `index.js` kept the old name, breaking every Windows
install. The in-repo `__tests__/` suite didn't catch it because napi-rs falls
back to the local `.node` binary when run from the repo.

## Files

| File                     | Purpose                                         |
|--------------------------|-------------------------------------------------|
| `smoke.mjs`              | Hello-world orchestration using `SqliteProvider`. |
| `check-engines.js`       | Assert the Node.js floor in all six packed manifests. |
| `run-local.sh` / `.ps1`  | Install from local tarballs (pre-publish).      |
| `run-registry.sh` / `.ps1` | Install from npm registry (post-publish).     |

## Parity

The smoke script MUST stay semantically in sync with the equivalent script in
the Python SDK (`sdks/duroxide-python/ci/smoke/smoke.py`). The duroxide-update-
manager agent owns keeping them in sync — see its instructions.
