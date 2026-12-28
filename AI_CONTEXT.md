# FuelSOS handover

A motorist in Yamunanagar should be able to rehearse one roadside request, see who owns it and confirm completion. Customers, providers, assistance partners and admins share a simulation. Never initiate actual dispatch, fuel transport or payment.

Read [setup](README.md), [current evidence](docs/PROGRESS.md), [F01–F15](docs/REQUIREMENTS.md) and [working rules](AGENTS.md). The [decision log](docs/DECISIONS.md) distinguishes the local SQLite implementation from a proposed durable deployment.

- Current branch is `experiment/immersive-v4` in FuelSOS-Lab. Stable V3 remains the default. The lab serves historic UI snapshots against the parent backend. Keep older branches, images and the parent database intact.
- React and esbuild own views. Three.js is optional. Leaflet displays geography. Node HTTP checks commands. SQLite stores local records. See [the trace](docs/ARCHITECTURE.md) before changing booking or ownership.
- Next task is to check ambiguous booking replies under F06. Distinguish a retry in the same modal from a new search. Browser recovery after a lost reply and refresh, user demand, throughput and hosted persistence remain unverified. Do not infer deployment from the existence of a Vercel build script.

## Reusable review request

Read F06, D02, the progress log, src/Booking.jsx and jobs.js. Trace a lost confirmation after a successful commit. Explain what survives a refresh. Return evidence by file, one unmet criterion and a proposed isolated test. For this review, do not edit files, touch the live database or send a real request.
