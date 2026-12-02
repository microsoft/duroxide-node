---
name: release-preparation
description: Preparing a duroxide-node npm release PR without publishing. Use when bumping the package version, finalizing the changelog, or preparing release changes for a maintainer.
---

# Preparing a duroxide-node Release

Prepare the public release changes for review. Registry publishing is performed
separately by a Microsoft maintainer through the internal release pipeline.

## 1. Confirm the Release

Before editing, identify:

- The target npm version without a `v` prefix.
- The changes that should move from `Unreleased` into the release.
- Whether the release is stable or a prerelease such as `-rc.0`.

Follow Semantic Versioning and the policy in
[RELEASE_POLICY.md](../../../RELEASE_POLICY.md).

A runtime-floor increase is a breaking change and requires at least the next
minor version while the SDK is on 0.x. The Node.js 22 floor on `main` must first
ship in **0.4.0**, not 0.3.1 or any other 0.3.x release.
No further 0.3.x releases are planned from the current release pipeline.

## 2. Synchronize npm Versions

Set the target version in:

- `package.json`
- Every `npm/npm/*/package.json`
- Every entry in `package.json` `optionalDependencies`

All six package versions and all five optional dependency versions must match.
Do not change the `Cargo.toml` package version as part of an npm-only release.

Also synchronize `engines.node` in the root and all five platform manifests,
including the root entry in `package-lock.json`. The 0.4.0 floor is `>=22`.
After packing, run `node ci/smoke/check-engines.js <tarball-directory>` to check
all six distributable manifests, not just the source files. A future intentional
floor increase must update this check, the loader hint in `lib/duroxide.js`,
its tests in `__tests__/native_loader.test.js`, and the runtime documentation.
This check covers GitHub-built tarballs, not internal-pipeline artifacts.

## 3. Finalize the Changelog

In `CHANGELOG.md`:

1. Keep an empty `## [Unreleased]` section at the top.
2. Add `## [X.Y.Z] - YYYY-MM-DD` below it.
3. Move the release changes under the appropriate Keep a Changelog headings:
   `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, or `Security`.
4. Describe user-visible behavior and dependency changes precisely.

Update other documentation only when the release changes make it inaccurate.

## 4. Open the Release Pull Request

The release preparation is complete when the version updates, changelog, and
required documentation are ready for maintainer review.

Create a pull request targeting `main`.

GitHub Actions validates the full SDK test suite, cross-platform builds, and
local-package smoke tests on the pull request.
Confirm the `Build & Smoke` workflow succeeds before merging and for the exact
approved release commit before tagging or publishing GitHub notes.

## 5. Maintainer Handoff

After the pull request is merged, the release-preparation PR work is complete.
Going forward, the release process requires a notes-only GitHub Release for each
new SDK version tag (`vX.Y.Z`, including prereleases), not `npm-v*` tags.
Existing historical releases and assets remain unchanged; do not backfill them
as part of this procedure. GitHub package assets ended with 0.2.4; install from npm.

Do not run `npm publish` or add publishing credentials, publishing workflows,
or internal pipeline configuration. A Microsoft maintainer runs the internal
release pipeline; npm publishing remains exclusive to that pipeline.

### Tag Authorization

Tag creation is a separate action requiring explicit developer authorization
for the version and exact release commit SHA, not the current tip of `main`.
Confirm the approved commit contains the merged release changes and has a
successful `Build & Smoke` run. Check local and remote tags first. If the tag
already exists, verify its commit matches the approved SHA and do not recreate it.
If absent and authorized, create it with `git tag "$TAG" "$RELEASE_SHA"` and push
only that tag with `git push origin "refs/tags/$TAG"`. Never move or delete tags.

### GitHub Notes

The notes step never creates a tag. Fetch the existing remote tag without force
and compare `git rev-parse "$TAG^{commit}"` with the exact approved release SHA.
Stop if the remote tag is missing or the commits differ. Inspect existing
GitHub release state, body, and assets before acting; do not create duplicates
or modify historical releases/assets. Stop on inconsistent state.

Use the tagged changelog and upgrade notes. Ask which order to use if timing is
unspecified: GitHub notes may precede or follow npm, independently of registry
publication. An explicit developer request to publish notes is approval; do not
ask again for the same action. Tag authorization alone is not notes-publication
approval. Without publication approval, a safe draft may be prepared.

Create notes with `gh release create "$TAG" --verify-tag --notes-file "$NOTES_FILE"`,
adding `--draft` for draft preparation, `--latest=false` for older/non-highest
stable versions, and `--prerelease` for prereleases. Check these flags when
publishing an existing draft too. Do not upload package assets.

If notes are published before npm, include "npm publication pending" and update
the status when npm publication is confirmed. If publication is abandoned,
update those notes to say the version was not published; never move or delete
the tag. GitHub Releases do not publish npm packages.
