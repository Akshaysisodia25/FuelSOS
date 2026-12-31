# FuelSOS local versions

On main, use a full history clone, npm ci and npm run v6. Open http://127.0.0.1:4174/ for V6. The preview menu uses this repository’s backend. Query strings select a UI, not a different database. Earlier branches can still require the old parent workspace. To run the historical interfaces without that dependency use the menu on main.

| Preview query | UI | Branch | Revision |
|---|---|---|---|
| ?ui=v6 | Latest web snapshot before consolidation | experiment/connected-v6 | 633cd0f |
| ?ui=v5 | City and fleet | experiment/realistic-v5 | 4c3253e |
| ?ui=v4 | Immersive | experiment/immersive-v4 | cdb792f |
| Android | Expo 0.2.9 | mobile/android-expo | 58b7adc |
| ?ui=v1 | Cinematic | archive/cinematic-v1 | 3e5cd04 |
| ?ui=v2 | Marketplace | archive/marketplace-v2 | 5a4f05c |
| ?ui=early | Illustrated | archive/interactive-v3 | 7468ede |
| ?ui=google | Google integration | archive/google-v3 | e7f11f4 |
| ?ui=v3 | OpenStreetMap | backup/main-before-v6-20261231 | 7d05482 |
| ?ui=v3 | Same UI plus original source images | backup/stable-v3 | 456b3bf |
| ?ui=v4 | Immersive before icon cleanup | experiment/immersive-v4 ancestor | 63b9e48 |
| ?ui=v4 | Immersive with transparent icons | experiment/immersive-v4 | a892a4b |

## Restore without overwriting

From FuelSOS-Lab run the desired line once to restore a separate checkout. To preview V4 before cleanup, stop the Lab server and run npm run lab from ../preview-before-icons. To return to V6 in the current preview, open /.

```sh
git worktree add --detach ../preview-cinematic 3e5cd04
git worktree add --detach ../preview-marketplace 5a4f05c
git worktree add --detach ../preview-illustrated 7468ede
git worktree add --detach ../preview-google e7f11f4
git worktree add --detach ../preview-stable 7d05482
git worktree add --detach ../preview-backup 456b3bf
git worktree add --detach ../preview-before-icons 63b9e48
git worktree add --detach ../preview-transparent a892a4b
```

~~~sh
git worktree add --detach ../preview-v4 cdb792f
git worktree add --detach ../preview-v5 4c3253e
git worktree add --detach ../preview-v6 633cd0f
git worktree add --detach ../preview-android android-v0.2.9
~~~

## Historical branch notes

The following commands and defaults describe the original development workspace. Local-only backup names may be replaced by the revision IDs shown. The consolidated workflow above supersedes these launch instructions.

## Artwork

V4 models originate in lab/v4/models.js and the town generator. The nine 192 × 192 lossless WebPs in lab/v4/icons use the original project sheet generated_images/exec-b5e8aa50-614d-4a3f-bd02-8bbebad96885.png. A generated transparency guide helped separate interior openings from light surfaces. Original colour pixels were used with edge decontamination and translucent shadows. The V4 entry alone remaps the service artwork. Run npm test for the dimension and alpha check.

## V5 · City

Local experiment on experiment/realistic-v5 at 7535421. The lab substitutes only the city module and poster for V5. The V4 interface, markers, vehicle models and simulation backend remain shared. V3 is still the lab default and hosted builds still target V4. Original procedural streets and buildings live in lab/v5, with the V4 service structures adapted for V5. The WebP is a Blender Cycles render of these meshes and the parked vehicle layout.

From FuelSOS-Lab with a clean working tree, run `git switch experiment/realistic-v5` then `FUELSOS_PORT=4177 npm run lab` and open http://127.0.0.1:4177/?ui=v5. Switch to /?ui=v4 to compare. For the exact original snapshot stop the server, run `git switch backup/immersive-v4` (cdb792f) and restart the lab. To inspect the exact V5 city snapshot run `git switch --detach 7535421`.

## V5 vehicle update

The latest experiment/realistic-v5 uses its own six original GLBs in lab/v5/models for the city and garage. Run `node lab/v5/export.js` from FuelSOS-Lab to rebuild from fleet.js. V5 alone uses loader.js for the local reflection map and asset routes. Blender rendered district.webp from the updated vehicle meshes with the original city layout.

Run `FUELSOS_PORT=4179 npm run lab` and visit http://127.0.0.1:4179/?ui=v5. To inspect the city before the fleet update, stop the server, use a clean working tree, run `git switch backup/v5-city` (236add5), and restart the lab. Return using `git switch experiment/realistic-v5`.

## V5 night mode

Local branch experiment/realistic-v5. Start with `FUELSOS_PORT=4182 npm run lab` and open http://127.0.0.1:4182/?ui=v5. Use the moon/sun control to switch. Day is the first-visit default. The preference is saved per origin under fuelsos-v5-theme. The static night poster uses the same original district and fleet, rendered with Blender Cycles via lab/v5/night-poster.py from the parked V5 GLB.

For the previous day-only fleet snapshot, stop the server and run `git switch backup/v5-day` (12673c7) with a clean tree. Restart the lab. To return, stop the server, run `git switch experiment/realistic-v5` and restart.

### V6 · 2026-12-28 · experimental SOS Copilot

Branch `experiment/connected-v6` starts at V5 commit `4c3253e`. The lab builds V6 with separate hooks and files under lab/v6. Use `?ui=v6` to opt in or `?ui=v5` to view the original. No production default change.

For the exact V5 checkout, stop the lab, save work, run `git switch backup/v5-final` and restart with `FUELSOS_PORT=4196 npm run lab`. To return, stop it, run `git switch experiment/connected-v6`, restart with the same command and open http://127.0.0.1:4196/?ui=v6.

The standalone V6 demo uses a temporary in-memory API, same-origin HTTPS checks and keyword matching. Ollama and Tesseract remain local only. Sessions and stock can reset between requests. Use fictional details. Deploy separately from V5 using the V6 staging command in docs/PROGRESS.md.
