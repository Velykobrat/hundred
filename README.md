# Hundred

**Break a whole into parts.**

Hundred is a system for describing a Whole through Parts, where every Part can become a new Whole. Use it to explore a team, project, budget, time, or anything else with parts.

[Open Hundred](https://hundred-pearl-ten.vercel.app) · [Screenshot capture guide](docs/screenshots/README.md) · [PWA documentation](docs/pwa.md)

[Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Release checklist](docs/release-checklist.md)

> **Українською:** Hundred допомагає описати ціле через частини. Кожну частину можна відкрити як нове ціле.

![Hundred home screen with Company, Monthly Budget, and Week saved Wholes](docs/screenshots/home-saved-wholes.png)

## How it works

**Whole → Parts → New Whole**

Create a Whole, add Parts, and open any Part to explore or add its own Parts. For example, a team can contain departments; each department can become a Whole containing its members. Navigate back to a parent or use **Levels** to move through the hierarchy.

Tap or click a saved Whole or structural Part card to open it. Long-press a card to enter reorder mode. Use **⋯** on either card for actions.

## Two kinds of Whole

### Structural Whole

A Structural Whole needs only a name. Use one for a hierarchy, list, organization, or project structure. Its Parts can be structural or measured, and quantity is optional. Switch between cards and a list without changing the data.

### Measured Whole

A Measured Whole has a positive quantity and a unit, such as a budget of 50,000 UAH or a week of 168 hours. Its Parts use the same unit and can be entered as amounts or percentages. Their total cannot exceed the Whole. Distribution shows readable values, percentages, bars, and remaining capacity; the icon-only Map shows proportions and lets you open a Part to divide it further.

A Structural Whole can contain another Structural Whole or a Measured Whole. For example: **Organization → Department → Department budget → Rent**. A Measured Whole contains measured Parts with the same unit.

## Templates

Hundred offers eight bundled templates in the New Whole flow. Start from scratch or filter and preview a ready-made structure, then create an independent local copy editable like any other Whole. Template content uses the interface language selected when the copy is created; changing language later does not rename it. Templates work offline after the PWA is installed.

## Key features

- Nested Wholes and Parts, with navigation to ancestors and neighboring Parts.
- Structural cards or lists, plus Distribution and an icon-only Map for measured Parts.
- Local search across saved Wholes and nested Parts, with paths to results.
- Reorder saved Wholes and sibling Parts; lock a Part to prevent opening it until unlocked.
- Edit and duplicate Wholes, and undo or redo changes.
- Mobile swipe navigation, a floating Add Part action, and a sticky header.
- Automatic icons and colors with manual overrides; child colors follow the parent color family.
- Keyboard-accessible forms and navigation.
- Local-first autosave, JSON backup/import, and offline PWA support.
- Ukrainian and English interface; light, dark, and system themes.

## Screenshots

These screenshots were captured before 1.3.0; measured views and visual styling have since changed.

### Structural Whole

Marketing is opened as a Whole within Company, with Content and Social Media as its Parts.

![Marketing opened within Company, showing its structural Parts without quantities](docs/screenshots/structural-whole.png)

### Measured Whole

Monthly Budget shows measured Parts, a proportional treemap, and the remaining amount.

![Monthly Budget showing measured Parts, 80 percent allocated, and 10,000 UAH available](docs/screenshots/measured-whole.png)

### Mobile

The Week Whole and its proportional Parts adapt to a narrow screen.

<img src="docs/screenshots/mobile-whole.png" alt="Week Whole on mobile, showing its Parts and remaining hours" width="360">

## Why Hundred?

Lists and quantities often sit at different levels of the same idea. Hundred lets a named structure and a measured amount live in the same hierarchy, without forcing a quantity onto every Part. Each Part can become the starting point for a closer look.

## Local-first and offline

No account or backend is required. Wholes, navigation, and preferences are stored in the current browser on the current origin; there is no automatic cloud synchronization. Export a JSON backup before clearing browser data or moving to another device. Import adds independent copies rather than replacing existing Wholes.

When no Hundred storage exists yet, the first launch creates two editable local examples: **Моє життя** (structural) and **Місячний бюджет** (measured). They are ordinary Wholes that you can edit or delete; they are not recreated when an existing collection is empty.

Open tabs detect stale writes and reload newer local data to reduce accidental overwrites. This is not collaborative editing or a guarantee against every conflict.

When at least one Whole exists, Home may show a non-blocking backup reminder. **Remind me later** postpones it for seven days; starting a backup download suppresses it for 30 days. Reminder timestamps are stored separately from the Wholes in the same browser and shared with other open tabs. A started download does not guarantee that the file was saved successfully.

The production PWA can work offline after its service worker and app assets have completed an initial online installation. An installable app shortcut is optional and browser support varies. A first page load alone does not guarantee the offline installation has finished; private browsing, storage eviction, clearing site data, or a different origin can affect availability. The cache is not a backup of your data.

Updates download in the background. When an update is ready, **Update now** reloads the requesting tab and warns about an open editable form. Development mode does not register a service worker. See the [PWA guide](docs/pwa.md) for installation requirements, cache policy, limitations, and manual offline/update checks.

## Data format and migration

The current storage and export format is **v3**, with an explicit structural or measured type on each node. The app accepts **v1 → v3**, **v2 → v3**, and **v3 → v3**: legacy nodes become measured, while values, units, IDs, hierarchy, active Whole, and valid navigation paths are retained. Invalid paths are shortened to the last existing ancestor.

The localStorage key `hundred.document.v1` is retained for compatibility; existing data is read without manual migration and the next save writes v3. Invalid saved data is not overwritten automatically. Imported Wholes receive new IDs. Undo/redo history is in memory and does not persist across reloads.

A percentage entered for a measured Part is converted to an absolute amount. Changing its parent's quantity does not automatically recalculate its Parts. Editing preserves a node's type and unit; changing either after creation is not currently supported. Colors and icons are optional v3 attributes and are included in backups and undo/redo.

When updating to 1.3.0, existing nodes using Auto may receive a different automatic icon or color once because the visual-selection algorithm changed. Manual icon and color choices remain unchanged. Thereafter, Auto visuals remain stable across reload, duplication, export/import, renaming, reordering, and interface-language changes.

## Technical limits

- Up to **20 Wholes**, and **5,000 nodes** and **41 levels** per tree.
- Measured values must be greater than zero and at most **1,000,000,000**, with up to **6 decimal places**; a comma or dot is accepted as the decimal separator.
- Names are limited to **120 characters** and units to **20 characters**. Browser storage capacity varies.
- Backup files are limited to **12 MB**, with a **4 million UTF-16 code unit** collection limit and a **2 million code unit** limit per Whole. Export validates the same limits before download. Import adds copies, so enough of the 20 Whole slots must be free.
- Search shows up to **100 results** and prompts for a more specific query when there are more.

## Development

The app uses **Next.js 16.4.6**, **React 19**, **TypeScript**, and **Tailwind CSS 4**. Use Node.js 24.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Data created there belongs to that browser and origin; it is separate from the deployed app.

## Architecture overview

- `src/types/node.ts` defines the discriminated Structural/Measured Node union.
- `src/lib/node-mode.ts`, `tree.ts`, and `document.ts` implement node modes, traversal, validation, tree edits, and the document codec.
- `src/lib/collection.ts`, `history.ts`, and `use-document.ts` handle collections, migration, backups, history, and local persistence.
- `src/components/` contains forms, navigation, structural views, the measured treemap, and local search.
- `src/lib/i18n.ts` provides Ukrainian and English UI text; `app/page.tsx` connects the workspace.
- `src/pwa/worker.js` and `scripts/build-pwa.mjs` define and generate the service worker and offline shell.

## Testing

```sh
npm test
npm run lint
npm run build
npm run test:e2e
npm run test:smoke
npm run check:release
```

Core tests cover structural and measured trees, precision and capacity, navigation, search, editing, history, import/export, and migrations. PWA tests cover worker behavior and build output; browser installation, storage eviction, and update lifecycle still require [manual PWA QA](docs/pwa.md#manual-qa-production-build).

GitHub Actions runs release-metadata, core/PWA, lint, and build checks, followed by Chromium E2E and Firefox/WebKit smoke jobs. Tag pushes matching `v*` run the same checks and verify release metadata without publishing a release. Vercel runs core/PWA tests, lint, and the production build; browser tests run in GitHub Actions.

### Browser E2E tests

Install Playwright's Chromium headless browser once, build the current app, then run the suite:

```sh
npx playwright install --only-shell chromium
npm run build
npm run test:e2e
```

Playwright starts the production server on `127.0.0.1:3217`; this port must be free. Rebuild after changing app code so the suite tests the current version. Each test uses its own browser context, isolated from your browser and other tests. The Chromium suite covers onboarding, structural and measured Wholes, validation, editing, deletion, undo/redo, persistence, language, theme, a mobile viewport, and accessibility-oriented keyboard, form, and dialog checks.

For the small Firefox and WebKit smoke suite, install browsers with `npx playwright install firefox webkit`, then run `npm run test:smoke`. It covers the main structural flow and is not a claim of full browser parity.

The browser suites block service workers. Offline app loading, browser installation, and the update lifecycle require the mocked PWA tests and [manual PWA QA](docs/pwa.md#manual-qa-production-build).

## License

Copyright © 2026 Vitalii. All rights reserved. Hundred's source code is available for portfolio viewing and review; other use requires permission, subject to applicable law and GitHub's Terms of Service. Third-party dependencies have their own licenses. See [LICENSE](LICENSE) for details.
