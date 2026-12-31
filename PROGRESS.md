# FuelSOS progress

## Milestones

| Date | Revision or branch | Outcome |
| --- | --- | --- |
| 23 Dec 2026 | 4011ce9 → 3e5cd04 | V1 established the simulation boundary, cinematic scene, four roles, SQLite sessions, ranking, OTP, invoices and audit |
| 23 Dec | 5a4f05c | V2 made the service marketplace and booking sheets primary |
| 23–24 Dec | 7468ede → e7f11f4 → 7d05482 | V3 added illustrated discovery, Google identity integration and then Leaflet with OpenStreetMap |
| 24–26 Dec | 63b9e48 → 22e7293 | V4 isolated the immersive town, repaired service alpha and modal images, bundled local provider artwork and separated hosted staging |
| 28 Dec | 12c4598, 1c2f3ff, cdb792f | Competing assignment, rollback, restore and retained-key retry tests. Requirements and design notes recorded |
| 28 Dec | 7535421 → 4c3253e | V5 added a detailed district, fleet, lighting and a separate hosted target |
| 28 Dec | 8a176e0, 6ab2d47 | V6 layered SOS Copilot and a temporary hosted API onto the city |
| 28 Dec | e759bfc, a9320cd | Android Expo client, location, alerts, protected device history and city integration |
| 30 Dec | 633cd0f, 58b7adc | Web logo-only vector intro and Android 0.2.9. The APK uses the bundled V6 WebView, handles origin-only messages and skips foreground replay |
| 31 Dec | 3da7676, b57275a | Combined web and mobile history, removed sibling server dependency, set switcher default to V6, restricted HTTP actions, locked dependencies and added regression tests |

## Problems that shaped the design

- Two requests could race to assign one partner. Transactional checks, a partial unique index and a competing-write test protect the invariant even if both screens showed availability.
- A lost HTTP reply can make the customer retry a booking. A stable owner/request pair prevents duplicate rows. Closing the modal can lose the key, so durable reconciliation is still needed.
- A WebView can report an origin without its trailing slash. Restrict accepted origins while handling both representations. The retry screen keeps the V6 shell. Keep splash lifetime separate from foreground events.
- A working developer folder hid an import of its parent app. A new full clone in a temporary directory revealed why installation and a real server start belong in the checks.
- Local SQLite and a warm serverless function have different lifetimes. A successful local restart test cannot establish hosted durability.

## Current status

Local V6, the temporary hosted demo and Android 0.2.9 are available for academic demonstration. See [verification](docs/VERIFICATION.md) for evidence and remaining gaps, [history](docs/PROGRESS.md) for implementation notes and [the original progress log](docs/EARLY_PROGRESS.md) for earlier status. Next work is reliable recovery, shared persistence, hardware checks and capacity measurement. No real commercial service operates here.
