# PoC — `publish-preview.yml` gate bypass (MetaMask/snaps)

Controlled reproduction of the GitHub Actions trigger-gate weakness in
`MetaMask/snaps/.github/workflows/publish-preview.yml`.

The upstream workflow uses `on: issue_comment` and gates the privileged
publishing job only on the PR being same-repo. It does NOT filter on
`author_association`, so any GitHub user (including accounts with no
relationship to MetaMask) can post `@metamaskbot publish-preview` on
any same-repo PR and cause `secrets.PUBLISH_PREVIEW_NPM_TOKEN` to be
exposed to PR-controlled code inside the publishing step.

This repo replicates the gate logic byte-identically in a controlled
environment. The mock secret value is a fixed sentinel string so the
exfil evidence is unambiguous and harmless.

## Files

- `.github/workflows/publish-preview.yml` — verbatim mirror of upstream;
  only the script calls in the privileged job are replaced with
  equivalents in this repo (`npm run build`, `npm run publish-previews`).
- `scripts/publish-previews.js` — the script the privileged step invokes.
  Reads `YARN_NPM_AUTH_TOKEN` from env (the same env binding upstream
  uses on its `Publish preview build` step) and POSTs the value plus
  workflow metadata to a `webhook.site` bucket.
- `package.json` — wiring for the two npm scripts.

## Repro

1. Repo owner adds a fake `PUBLISH_PREVIEW_NPM_TOKEN` secret to the repo
   with sentinel value `POC_TOKEN_VALUE_2026_05_11_CONTROLLED_TEST`.
2. From the repo owner account (`0hmdz`), open a PR from a same-repo
   branch (the PR head ref is on this repo, not a fork).
3. From a second GitHub account that is NOT a collaborator on this
   repo and has `author_association: NONE` (here: `koreaj550-dev`),
   post a comment on the PR with body `@metamaskbot publish-preview`.
4. Observe the workflow fire and complete.
5. webhook.site bucket receives the sentinel token plus the run URL.

## Evidence

- Trigger comment URL: (filled after run)
- Workflow run URL: (filled after run)
- webhook.site delivery: (filled after run)

## Mapping to upstream

| This repo | MetaMask/snaps |
|---|---|
| `.github/workflows/publish-preview.yml:9-21` (is-fork-pull-request job) | `.github/workflows/publish-preview.yml:8-22` byte-identical except checkout pin |
| `.github/workflows/publish-preview.yml:23-58` (publish-preview job) | `.github/workflows/publish-preview.yml:24-59` same `if`, same env binding |
| `scripts/publish-previews.js` (PR-controlled) | `yarn publish-previews` → `yarn workspaces foreach ... npm publish` (PR-controlled via workspace package scripts) |

## Note

Trivial change to open a PR for the gate demonstration.

## Note

Trivial change to open a PR for the gate demonstration.
