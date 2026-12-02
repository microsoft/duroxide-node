# Release Policy

`duroxide` and its platform packages are published to npm by Microsoft's
internal open-source release infrastructure. Registry publishing credentials
and execution remain outside this repository.

## Contributor Workflow

Contributors can prepare a release through a pull request:

1. Keep the root package version, every `npm/npm/*/package.json` version, and
   all platform `optionalDependencies` aligned. Keep `engines.node` aligned
   across all six manifests and the lockfile root, and check the packed tarballs.
2. Update `CHANGELOG.md` and relevant documentation.
3. Open a pull request for review. GitHub Actions runs the build, tests, and
   package smoke checks.

After the release change is merged, a Microsoft maintainer runs the internal
release pipeline to build and publish the packages to npm.

## Supported Runtimes

A runtime-floor increase requires at least the next minor SDK version on 0.x.
The Node.js 22 floor on `main` must first ship in 0.4.0, not a 0.3.x patch.
No further 0.3.x releases are planned from the current release pipeline.
See the [user guide](docs/user-guide.md#installation) for installation requirements.

## Publishing Boundary

- Do not run `npm publish` for the Microsoft release.
- Going forward, every new SDK version tag (`vX.Y.Z`, including prereleases)
  must have a notes-only GitHub Release using that tag's changelog and upgrade
  notes. `npm-v*` tags are not SDK release tags. Existing historical releases
  and assets stay unchanged; this rule does not require historical backfills.
- Creating a tag requires explicit developer authorization for the exact
  approved release commit. The notes step never creates tags: verify the
  existing immutable tag points to that commit and use `--verify-tag`.
  Confirm `Build & Smoke` passed for the approved release commit; its packed
  engines check covers GitHub-built tarballs, not internal-pipeline artifacts.
- The developer's request controls timing: the GitHub Release may precede or
  follow npm publication and is independent of internal registry publication.
  Ask for timing if unspecified. An explicit request to publish notes approves
  that action; tag authorization alone does not. A safe draft may be prepared.
  If notes precede npm, mark npm publication pending; if publication is abandoned,
  update those notes to say the version was not published.
- Check existing release state, notes, and assets before acting. Never create
  duplicates; stop on inconsistencies rather than altering historical assets.
  Use `--latest=false` for older/non-highest stable releases and `--prerelease`
  for prereleases. Do not move, recreate, or delete tags, upload package assets,
  or add publishing workflows. GitHub Releases do not publish npm packages;
  npm publishing remains exclusively in Microsoft's internal release pipeline.
- Do not request or store Microsoft publishing credentials in this repository.

GitHub package assets ended with 0.2.4; install packages from npm.

For release questions, open a GitHub issue without including credentials or
internal pipeline configuration.
