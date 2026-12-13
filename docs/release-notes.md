# Hundred 1.3.0 — Measured Experience (unreleased)

Hundred 1.3.0 improves how measured structures are read and explored, especially on smaller screens, while preserving the local-first Whole → Parts → New Whole model.

## Highlights

- **Distribution** is the default measured view, showing values, percentages, proportional bars, and remaining capacity.
- The icon-only **Map** keeps proportional navigation available without crowding tiles with text.
- Wholes and Parts receive automatic icons and colors, with independent manual overrides. Automatic child colors follow the parent color family.
- Automatic visual identity remains stable across duplication and backup import while full node IDs remain fresh.
- The eight bundled templates use a consistent icon system in the library and preview.

## Compatibility

Existing nodes using Auto may receive a different automatic icon or color once after updating to 1.3.0 because the selection algorithm changed. Manual icon and color choices remain unchanged. Afterward, automatic visuals remain stable across reload, duplication, export/import, rename, reorder, and interface-language changes.

Hundred remains local-first without a backend, accounts, or cloud synchronization. The v3 storage and backup formats remain unchanged.
