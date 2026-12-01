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
ship in **0.4.0**, not 0.3.1 or any other 0.3.x release. Prepare any 0.3.x patch
from a branch based on `v0.3.0`, preserving its Node.js 18 floor.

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
floor increase must update this check and the supported-runtime documentation.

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

## 5. Maintainer Handoff

After the pull request is merged, the release-preparation PR work is complete.
The release process also requires a notes-only GitHub Release for every release
tag.

Do not run `npm publish` or add publishing credentials, publishing workflows,
or internal pipeline configuration. A Microsoft maintainer runs the internal
release pipeline; npm publishing remains exclusive to that pipeline.

Create the required notes-only GitHub Release on the existing immutable version
tag, using the changelog and upgrade notes from that tag. Creating a new tag
requires explicit developer authorization. The developer's request controls
timing: the GitHub Release may precede or follow npm publication and is
independent of internal registry publication. Do not move or recreate tags or
upload package assets. GitHub Releases do not publish npm packages.
