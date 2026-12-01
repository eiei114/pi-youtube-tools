# Contributing

Thanks for helping improve this Pi package.

## Development

```bash
npm install
npm run ci
```

## Local Pi testing

```bash
pi -e .
```

## Pull requests

Before opening a PR:

- Run `npm run ci`
- Update docs when behavior changes
- Update `CHANGELOG.md` for user-facing changes
- Keep package contents small and intentional

## Release

Releases use npm Trusted Publishing. Do not add `NPM_TOKEN` to GitHub Secrets.

```bash
npm version patch
git push
```

Merging to `main` does not create a release on its own: `auto-release.yml` is named **Release (manual)** and runs only on `workflow_dispatch` from `main`. After the version bump is merged, dispatch that workflow; it creates the semver tag and GitHub release, then dispatches `publish.yml`. See [`docs/release.md`](docs/release.md) for the full flow.