# btu-finder

Air conditioner sizing calculator for homeowners and installers in Brazil: BTU capacity, running
cost and electrical guidance.

For now the app only shows its name and what it is for; the calculator is not built yet.

Everything runs in the browser: there is no server, account or analytics.

## Run

Needs Node.js 22.12+, 24 or 26+, and the pnpm version named in `packageManager` in `package.json`.

```sh
pnpm install
pnpm dev        # run locally at http://localhost:5173/btu-finder/
pnpm build      # static files in dist/
pnpm preview    # serve the built files at http://localhost:4173/btu-finder/
```

## Check

```sh
pnpm check      # formatting, code style, types, tests and build (what CI runs)
pnpm format     # fix formatting
```

## Publish

The `CI` workflow runs `pnpm check` on every pull request. On a push to `main`, once the checks pass,
it publishes `dist/` to GitHub Pages at <https://assisrafael.github.io/btu-finder/>.

The repository's **Settings → Pages → Source** must be **GitHub Actions** (already set).
