# Release Policy

`duroxide` and its platform packages are published to npm by Microsoft's
internal open-source release infrastructure. Publishing credentials and release
execution remain outside this repository.

## Contributor Workflow

Contributors can prepare a release through a pull request:

1. Keep the root package version, every `npm/npm/*/package.json` version, and
   all platform `optionalDependencies` aligned.
2. Update `CHANGELOG.md` and relevant documentation.
3. Open a pull request for review. GitHub Actions runs the build, tests, and
   package smoke checks.

After the release change is merged, a Microsoft maintainer runs the internal
release pipeline to build and publish the packages to npm.

## Publishing Boundary

- Do not run `npm publish` for the Microsoft release.
- Only when explicitly requested, a maintainer may create a notes-only GitHub
  Release on an existing immutable version tag, using the changelog and upgrade
  notes from that tag. Do not move or recreate tags, attach release assets, or
  add publishing workflows. GitHub Releases do not publish npm packages;
  npm publishing remains exclusively in Microsoft's internal ESRP release pipeline.
- Do not request or store Microsoft publishing credentials in this repository.

For release questions, open a GitHub issue without including credentials or
internal pipeline configuration.
