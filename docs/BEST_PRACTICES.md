# Engineering practices

## Local workflow

1. Read [progress](PROGRESS.md) and identify the [requirement](REQUIREMENTS.md) under test. Capture a failing example before fixing a defect.
2. Check git status and the current revision. Keep version-specific presentation under lab/v4, lab/v5 or lab/v6. Changes to shared components can affect several versions.
3. Use the existing ES modules and React components. Keep money in integer rupees in this implementation, times in epoch milliseconds and appointment input in India time. Route matching through [matching.js](../matching.js) and validate on the server. Document a unit migration before changing it.
4. Run `npm test`, `npm run build` and `git diff --check`. Run `node lab/preview.js --check` for versioned bundles. Log the Node version, scope, failures and missing browser checks.
5. Stage specific paths. Inspect `git diff --cached`, run `git diff --cached --check` and verify the commit with `git show --stat HEAD`. Preserve existing branches and private configuration.

## Change checklist

- **Inputs.** Check the JSON body, origin and session, then role, ownership and current state. Validate IDs, bounded amounts, area, time and allowed transitions. Parameterise SQL. Recalculate prices on every confirmation.
- **Writes.** Use one transaction for a state change and its audit entry. Keep external calls outside the transaction. Handle a stale offer as a conflict. Never silently create a fresh request key on a retry.
- **Errors.** Distinguish validation, denial, conflict and uncertain transport outcomes. Display the next safe action in text and keep editable fields where possible. Show success only after confirmation. Avoid dumping stack traces into responses.
- **Data.** Use synthetic fixtures in memory or disposable directories. Never test against the user's SQLite file. Keep secrets, coordinates, passwords, OTPs and cookies out of logs, screenshots and commits. Do not upload the workspace to host a demo.
- **Images and maps.** Keep the V4 asset catalogue local. Test phone and desktop, hard refresh, a failed photo, a denied location, keyboard navigation, reduced motion and unavailable WebGL. Confirm service actions work without the town. Do not bulk-fetch map tiles.
- **Regression.** Pair a permitted action with a rejection. For assignment changes run `node --test foundation.test.js` and review the saved partner and event count. For a restore drill, stop writers and use a copy of a disposable fixture. Compare before/after IDs without replacing the live file.
- **Operations.** Report version, action, status and timing without personal data. Keep Vercel staging separate. The temporary demo does not provide durable accounts. Never treat a local build as evidence of a public deployment.
