# btu-finder

Air conditioner sizing calculator for homeowners and installers in Brazil: BTU capacity, running
cost and electrical guidance.

For now the app shows a preview of its controls; the calculator is not built yet.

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

## Style

Shared controls are in `src/ui/`, and styles and colours in `src/app.css`; the theme follows the
device. The font is [Nunito](https://github.com/googlefonts/nunito) (Latin subset), served from
`public/fonts/` under the [SIL Open Font License](public/fonts/OFL.txt).

## Publish

The `CI` workflow runs `pnpm check` on every pull request. On a push to `main`, once the checks pass,
it publishes `dist/` to GitHub Pages at <https://assisrafael.github.io/btu-finder/>.

The repository's **Settings → Pages → Source** must be **GitHub Actions** (already set).
