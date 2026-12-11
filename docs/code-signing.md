# Code signing policy

Free code signing provided by [SignPath.io](https://signpath.io), certificate by [SignPath Foundation](https://signpath.org).

> Status: applying. Current releases are not signed yet.

## What is signed

Only the Windows installers built from this public repository by GitHub Actions
([`release.yml`](../.github/workflows/release.yml)):

- `BootConnect_<version>_x64-setup.exe`
- `BootConnect_<version>_x64_en-US.msi`

Nothing built on a personal computer is ever signed.

## Team roles

- Committers and reviewers: [sasmeee](https://github.com/sasmeee)
- Approvers: [sasmeee](https://github.com/sasmeee)

Every signing request is approved by hand. All team members use multi-factor
authentication for GitHub and SignPath.

## Privacy

See the [privacy policy](../PRIVACY.md).
