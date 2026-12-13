# Hardening notes

## Backup validation

Import limits collection JSON to 4,000,000 UTF-16 code units and each decoded Whole to 2,000,000 code units, alongside schema, depth and node limits. The file limit is 12,000,000 bytes: UTF-8 needs at most three bytes per UTF-16 code unit. This supports valid multilingual backups above the old 4 MB file limit while retaining a bounded read before parsing.

Before download, export runs the same size and structure validation as import. If a collection exceeds a limit or stored data is invalid, Hundred reports the reason rather than producing an unimportable backup. Keep the affected tab and data intact and reduce the collection size where possible; browser storage quotas vary. Import adds copies and therefore also requires enough free Whole slots. Verify recovery in an isolated profile without deleting personal data.

Import and duplication generate fresh full IDs while preserving a visual token in each ID. Automatic icons and colors are derived, not stored as additional metadata; explicit icon and color choices remain in v3 data. Cloning validates the resulting size before storage. Legacy non-UUID IDs can become longer UUIDs, so a copy close to the existing limit can still be rejected safely.

## Deferred engineering work

- **DEFERRED / LOW:** First-launch initialization is not atomic across simultaneous browser tabs. Two tabs opened at the exact same first-launch moment could theoretically race while checking and writing localStorage. The existing conflict check reduces but does not eliminate this race.
- `addPart` validates by serializing and decoding a Whole. This preserves strict invariants but costs a full traversal and allocation; retain it until an equally strict alternative is tested.
- Tree searches and counts still traverse nested data; profile large valid trees before adding state indexes or caches.
- An application-wide Content Security Policy needs a separately tested hash or nonce strategy for the inline preference bootstrap, Next.js and the offline shell. The existing worker-specific policy remains in place.

## Recommended main branch protection

Require a pull request where practical and require the `validate`, `e2e`, and `browser-smoke` checks before merging. Block force pushes and branch deletion. For a solo maintainer, configure an appropriately controlled override so urgent recovery is possible. Confirm the current repository rules and exact check names in GitHub before enabling them.
