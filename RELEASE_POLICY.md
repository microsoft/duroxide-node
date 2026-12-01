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

Use maintained Node.js releases and current security patches. Review the
[Node.js release schedule](https://nodejs.org/en/about/previous-releases) before
each release; Node.js 22 reaches end of life on 2027-04-30. Plan runtime-floor
increases before end of life and document their migration requirements.

A runtime-floor increase requires at least the next minor SDK version on 0.x.
The Node.js 22 floor on `main` must first ship in 0.4.0, not a 0.3.x patch.
Prepare 0.3.x patches from a branch based on `v0.3.0`, keeping its Node.js 18
floor. See the [user guide](docs/user-guide.md#installation) for installation
requirements.

## Publishing Boundary

- Do not run `npm publish` for the Microsoft release.
- Every release tag must have a notes-only GitHub Release, using the changelog
  and upgrade notes from that tag. Create it on the existing immutable version
  tag; creating a new tag requires explicit developer authorization.
- The developer's request controls timing: the GitHub Release may precede or
  follow npm publication and is independent of internal registry publication.
  Do not move or recreate tags, upload package assets, or add publishing
  workflows. GitHub Releases do not publish npm packages; npm publishing
  remains exclusively in Microsoft's internal release pipeline.
- Do not request or store Microsoft publishing credentials in this repository.

For release questions, open a GitHub issue without including credentials or
internal pipeline configuration.
