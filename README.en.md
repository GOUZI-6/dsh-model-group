# dsh-model_group

Browse models grouped by **access source**, and **switch the current session the moment you pick one**. The entry lives inside the shipped model menu (it no longer takes a separate button slot on the composer toolbar).

> 中文说明见 [README.md](README.md)。

## What it solves

| Requirement | How |
| --- | --- |
| Pick to switch | Clicking a model calls the host's `ModelDirectory.select()` directly; on success the drawer closes, with no second confirmation |
| Titlebar overlap | The drawer root starts below `--dsh-frame-chrome-top`, so it never covers the Windows custom titlebar's minimise/maximise/close buttons |
| No separate "model sources" button | The button on `conversation.input.right` was removed; it is now one row inside the `conversation.input.model.options` menu |
| Naming | Package name, namespace and directory are all `dsh-model_group` |

## Requirements

| Item | Requirement | Why |
| --- | --- | --- |
| DSH | **`>=0.2.2-0`** (`engines.dsh`) | The plugin hangs off the `conversation.input.model.options` subslot, which was **introduced in 0.2.2**. 0.2.1 and earlier only render `.label`, so the entry would simply never appear. |
| Node | `>=22` | Matches the runtime bundled with DSH desktop. |

When `engines` is not satisfied the plugin manager **rejects the installation outright** (`incompatible-version`); it does not silently degrade.

## Usage

1. Click the model name under the composer (or run `/model`) to open the shipped model menu.
2. Find the row `Model sources · <current model>` and click it.
3. The drawer opens from the right: the first level lists access sources only (with a model count each); clicking one goes to the second level.
4. Click any model in the second level — the session switches immediately and the drawer closes.

The first level never lists individual models. The second level shows a search box once a source has more than 6 models.

## Installation

### Option 1: from npm (2.0.0)

npm carries **2.0.0** right now. From a terminal (replace `desktop` with your profile name):

```bash
dsh plugin --profile desktop add dsh-model_group
```

This forwards to pnpm inside the profile directory. The official DSH catalogue indexes this npm package (`source: npm`).

2.0.1 is not on npm yet — the new `icon.png`, `README.en.md` and `scripts/check.mjs` live only in the repository. Use **Option 3** to get 2.0.1.

### Option 2: via a plugin market index (self-hosted index source)

In DSH open **Plugins** on the left, enable **Custom plugin index** under **Experimental plugins**, go to **Discover** and add the index source:

```text
https://raw.githubusercontent.com/GOUZI-6/dsh-model-group/main/market-index.json
```

Then find **Model sources (dsh-model_group)** in the Discover list and install it.

### Option 3: install straight from GitHub

In a session that can run `plugin_manager`:

```json
{ "action": "install_bundle", "target": "git+https://github.com/GOUZI-6/dsh-model-group.git" }
```

The install pins the repository to a specific commit; re-run the same command to upgrade.

### Option 4: local directory (developers)

Clone or copy this repository, then pass the local path to `plugin_manager`:

```json
{ "action": "install_bundle", "target": "<local directory path>" }
```

After upgrading, the page must be reloaded once (bundles go through `dsh.client`, so they take effect after a reload).

Uninstall:

```json
{ "action": "remove_bundle", "target": "dsh-model_group" }
```

## Data source (why no model can be invented)

Every "source → model" pair in the drawer comes from **the host's per-session model directory**:
`ctx.modelDirectories.directoryFor(sessionId).store` → `ModelDirectoryState.groups` (`ModelProviderGroup[]`).

That is the very same directory the shipped model picker uses (internally via `session.models`), therefore:

- there is no hard-coded model table anywhere in the plugin;
- every listed entry is something the host can actually switch to right now;
- the directory only returns routable providers, so there is no "guess the owner" step;
- sources that fail to load are listed separately from `state.failures` (name + error reason) — never silently dropped, never merged into another source.

See [docs/DETAIL.md](docs/DETAIL.md) for implementation details; [docs/CLASSIFICATION.md](docs/CLASSIFICATION.md) holds a real snapshot captured on this machine (**a historical snapshot from the v1 era**; for v2 the live result is whatever "Refresh list" returns in the drawer).

## Design decisions

- **Switch only, never touch the global default**: `select()` affects the current session's model choice only; it does not write `agentDefaultModel`.
- **Never replace the shipped seat**: `conversation.input.model` is still rendered by the shipped component. The plugin only appends one row to its `.options` subslot, so the shipped model list, search and reasoning-effort controls all behave exactly as before.
- **Pick to switch, no second confirmation**: matches the requirement; on failure the drawer stays open and shows `code: message` at the top.
- **`reasoningEffort` is not passed**: the host fills in that model's default effort, which avoids fighting the shipped effort slider.
- **The drawer lives in `shell.overlay`**: the shipped menu is a portal overlay, so a drawer nested inside it would be clipped; the menu row therefore only *opens* it, and a root-level overlay hosts the drawer.

## Files

| File | Purpose |
| --- | --- |
| `index.js` | Host-side entry (v2 has no host-side assembly; kept for the bundle contract) |
| `client.js` | All UI and interaction: menu row, drawer, two-level views, switching, styles |
| `cordis.patch.yml` | Patch that inserts the bundle into a profile |
| `locale/zh.json`, `locale/en.json` | Plugin description (metadata in Settings → Plugins) |
| `icon.svg` | Plugin icon (the host bundle spec accepts SVG) |
| `icon.png` | 512×512 raster icon (the community catalogue only takes png/jpg/jpeg/webp) |
| `docs/DETAIL.md` | Implementation details, API rationale, edge cases |
| `docs/CLASSIFICATION.md` | Real "source → model" snapshot captured on this machine (historical, v1 era) |
| `scripts/check.mjs` | Self-check: index format, version consistency, file completeness |
| `scripts/push-via-api.mjs` | Maintainer tool: push commits through the GitHub API (fallback when local git transport is broken) |
| `.github/workflows/ci.yml` | CI: runs `scripts/check.mjs` on every push and pull request (**local only** — pushing a workflow needs a token with the `workflow` scope, which the current one lacks) |

## Maintainers: publishing a new version

1. Bump `package.json`'s `version`, then commit.
2. Take that commit's SHA (`git rev-parse HEAD`) and update `market-index.json`:
   - add (or replace) the version entry under `versions`: `version`, `publishTimestamp` (Unix seconds), `source.commit` (the new SHA).
   - `source.commit` must point at a commit that really exists; the host fetches by it when installing.
3. Push the repository and the index to GitHub. If local git transport is unavailable (proxy or credential problems), use the bundled tool:

   ```bash
   GH_TOKEN=<token> node --use-system-ca scripts/push-via-api.mjs "release vX.Y.Z" package.json market-index.json <other changed files...>
   ```

   It goes blob → tree → commit → update `main` through the GitHub REST API; `GH_TOKEN` needs write access to the repository (`repo` scope).
4. Verify with the official parser (any environment with `@deepseek-ai/dsh-plugin-market-index` installed):

   ```js
   const { parseMarketIndex } = require('@deepseek-ai/dsh-plugin-market-index');
   parseMarketIndex(JSON.parse(fs.readFileSync('market-index.json', 'utf8')), 'https://raw.githubusercontent.com/GOUZI-6/dsh-model-group/main/market-index.json');
   ```

   It throws when the format is invalid; when it passes, existing users only need to refresh Discover to see the new version.

   You can also run the repository's own check first — it needs no dependencies:

   ```bash
   node scripts/check.mjs
   ```

## License

MIT © GOUZI-6
