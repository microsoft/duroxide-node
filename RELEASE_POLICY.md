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

The supported Node.js floor is defined by the package manifests' `engines.node`.
Increasing it is a breaking change requiring at least the next minor SDK
version on 0.x. Maintenance releases are not supported by the current release
flow and require a separate approved plan.

## Publishing Boundary

- Do not run `npm publish` for the Microsoft release.
- Do not upload package assets or add publishing workflows.
- Do not request or store Microsoft publishing credentials in this repository.

## GitHub Releases

Every new SDK version tag must have a notes-only GitHub Release using that tag's
changelog and upgrade notes. Verify the immutable tag matches the approved
release commit; creating tags requires separate explicit authorization.
The notes step never creates tags or duplicates releases. Adopting this policy
does not change existing tags or releases; never move, recreate, or delete tags.

The developer's request controls whether notes precede or follow npm publication.
Ask if timing is unspecified. An explicit request to publish notes is approval;
tag authorization alone is not. A safe draft may be prepared without publication
approval. If notes precede npm, mark publication pending and update the status
when confirmed or abandoned. Stop on inconsistent release state.

GitHub Releases are independent of npm publication and do not publish packages.
See the [release-preparation skill](.agents/skills/release-preparation/SKILL.md)
for verification and publication steps.

For release questions, open a GitHub issue without including credentials or
internal pipeline configuration.
