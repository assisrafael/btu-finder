# btu-finder

Air conditioner sizing calculator for homeowners and installers in Brazil: BTU capacity, running
cost and electrical guidance.

The app estimates the size to buy from four questions about a room (the quick level of
[the calculation rules](docs/CALCULATIONS.md)). The same room can be refined with questions about
windows, walls, roof, floor, use and climate (the detailed level), and then with the city, materials,
colours and orientation of the walls and roof and the outdoor air taken in (the full level,
[full thermal load rules](docs/THERMAL_LOAD.md)).

A room is created on one screen: its name, the level of detail and the questions. The estimated size
stays at the bottom, updating as answers change, or says which answers are still needed. "Save" keeps
the room and opens its result, which shows the size to buy first. The result's details are in
sections that start closed, each with a short answer in its header. One shows how much each factor
adds. Another compares the estimated monthly electricity use and cost of an inverter and a
conventional unit; the electricity price typed there is kept on the device. The last suggests a
typical circuit breaker and wire for the recommended size at 127, 220 or 380 V, or says that there is
no reliable figure.

The first screen lists the saved rooms (tabs at the bottom switch between rooms and jobs). Tapping a
room opens its result (or its questions, while answers are missing or refused). "Edit" opens the
questions again, to change the name and the answers; they are kept when "Save" is tapped, and leaving
with unsaved changes asks whether to discard them. Hours, days and voltage changed on the result are
saved as they are changed. A room's "⋯" menu renames it, adds it to a job or takes it out, and
deletes it, with an offer to undo that lasts until the next change. Rooms are kept on the device only
(`localStorage`, format in `src/rooms.storage.ts`).

"Share" on the result opens a report of the room, with every answer used and every figure, to print or save
as PDF with the browser, or to send as text where the device can share.

Saved rooms can be grouped into jobs, one per client or property. The jobs list has a "New job"
button, and each job's "⋯" menu renames or deletes it. A job shows the number of rooms, the total
capacity to buy, the total monthly use and cost, inverter and conventional apart, and its rooms, each
with the same menu as on the rooms list. "Add room" starts a new room in the job or adds a saved one
that is in none. A room belongs to at most one job, and deleting a job keeps its rooms. Deleting a job
or a room can be undone until the next change; undoing a job puts its rooms back in it. A job also
opens one report, with its totals followed by every room, to print or send the same way.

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

## Install and offline use

The published app can be installed from the browser (its menu, or the icon in the address bar; on
iPhone and iPad, **Share → Add to Home Screen**) and then opens in its own window. There is no app
store release.

After one visit online it works with no connection: the build writes `sw.js`, a service worker
(`src/sw.js`) that keeps a copy of every built file, including the font. A newly published version is
downloaded when the app is opened or brought back to the front; the app then shows a notice, and
reloads only when its button is pressed. What is saved on the device is not touched.

This runs only in the built app (`pnpm build`, then `pnpm preview`), not in `pnpm dev`. The icons are
in `public/icons/`: the PNG files are rendered from the SVG files next to them.

## Languages

The app is in Portuguese (Brazil) or English. On first open it follows the phone's preferred
language, with Portuguese for any language other than those two. The language is changed in Settings,
opened by the gear on the rooms and jobs lists, and that choice is kept on the device. Each
screen's texts go in its own `*.messages.ts` file, declared with `defineMessages` (`src/i18n.tsx`):
a text missing in either language fails the type check. Read and write numbers with
`src/numbers.ts`, which follows the language.

## Style

Shared controls are in `src/ui/`, and styles and colours in `src/app.css`; the theme follows the
device. The font is [Nunito](https://github.com/googlefonts/nunito) (Latin subset), served from
`public/fonts/` under the [SIL Open Font License](public/fonts/OFL.txt).

## Publish

The `CI` workflow runs `pnpm check` on every pull request. On a push to `main`, once the checks pass,
it publishes `dist/` to GitHub Pages at <https://assisrafael.github.io/btu-finder/>.

The repository's **Settings → Pages → Source** must be **GitHub Actions** (already set).
