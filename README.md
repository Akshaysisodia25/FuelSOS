# FuelSOS · V6

[Try the web demo](https://fuelsos-v6-demo.vercel.app/) · [Android 0.2.9 APK and release notes](https://github.com/Akshaysisodia25/FuelSOS/releases/tag/android-v0.2.9) · [Interview guide](INTERVIEW_PREPARATION.md)

FuelSOS is an academic roadside assistance simulator for Yamunanagar, Haryana. Explore a miniature city or go straight to booking. **Every provider offer, fuel delivery, dispatch, payment, refund and moving rescue vehicle is simulated.** No one is sent. Use fictional details and a unique test password. For immediate danger in India contact 112 directly.

![Live V6 homepage showing the service picker and miniature city](docs/v6-home.jpg)

## The problem

A stranded driver may know the symptom but have no workshop contact, price estimate or way to follow progress. A list of phone numbers leaves the driver to check location, compatibility and cost on their own.

FuelSOS tests three ideas. Help a driver describe the fault, make quotes comparable before confirmation and let each participant see the relevant next step. The local version supports four roles. The hosted demo trades persistence for easy access. No market validation or operating fleet is claimed.

## Start here

| Read | What to look for |
| --- | --- |
| [Features](FEATURES.md) | What actually works and which data is simulated |
| [Architecture](ARCHITECTURE.md) | UI composition, server boundaries and a request trace |
| [API reference](API_DOCUMENTATION.md) | JSON commands, access, examples and errors |
| [Database](DATABASE.md) | Six SQLite tables, indexes and transaction rules |
| [Progress](PROGRESS.md) · [Versions](UI_VERSIONS.md) | Milestones, preserved branches and rollback |
| [Interview preparation](INTERVIEW_PREPARATION.md) | Pitches, questions, trade-offs and code walkthroughs |
| [Checks and security](docs/VERIFICATION.md) · [Android](mobile/README.md) | Reproduction steps and test limits |
| [Requirements](docs/REQUIREMENTS.md) · [Decisions](docs/DECISIONS.md) · [Roadmap](docs/ROADMAP.md) | Earlier design goals and rationale |

## Try two different workflows

1. **No account needed.** Open SOS Copilot → Rescue. Choose Flat tyre, Model Town, Car, Local road and no required part. North Garage has a sample ₹159 quote. Approve the simulation, watch the 30-second trip and confirm completion. Try a family invitation in another tab with fictional data. An invitation grants access to the case.
2. **Account workflow.** Register a test customer, add a vehicle, choose a pickup and request quotes. Confirm the total. When no registered business qualifies, a demo provider advances on refresh. Open My bookings, wait about a minute for arrival, use the displayed simulation code, then review and download the text invoice. For role testing see [the four-role walkthrough](FEATURES.md#four-role-walkthrough).

### City views

These are the actual day and night fallback renders used by the city. They show the fictional scene without UI controls. The [interactive version](https://fuelsos-v6-demo.vercel.app/) adds vehicle motion, service markers and the account interface.

| Day | Night |
| --- | --- |
| ![Miniature road junction and buildings in daylight](lab/v5/district.webp) | ![Same district with night lighting](lab/v5/night.webp) |

## Run locally

Use Git with **full history** for the UI switcher, npm and recent Node.js with built-in SQLite. The clean checkout was tested on Node 26.13.1. Hosted staging targets Node 24. Start from the repository root.

~~~sh
git clone https://github.com/Akshaysisodia25/FuelSOS.git
cd FuelSOS
npm ci
npm run v6
~~~

Open [local V6](http://127.0.0.1:4174/). Use the version menu or [V3](http://127.0.0.1:4174/?ui=v3). Restart after edits. The server binds to loopback and creates ignored fuel.sqlite on first database use. No sibling project or cloud accounts are required.

| Command | Purpose |
| --- | --- |
| npm test | Run Node tests, including archived builds and temporary database checks |
| npm run build:v6 | Generate a separate Vercel directory under .private with assets and an API handler. Does not publish |
| npm run build | Build the earlier shared marketplace into dist and create its offline preview |
| npm run lab | Launch the switcher after building dist |
| npm run dev | Watch the earlier shared UI on port 4173 |
| npm start | Serve an existing dist on port 4173 |

### Android

Run these commands after root npm ci. Expo bundles the same V6 interface into a WebView and adds native device features. The packaged app uses the hosted demo for server operations. The browser preview uses a limited local API.

~~~sh
cd mobile
npm ci
npm run lint
node checks.mjs
npm run bundle
npm run preview
~~~

Open [Expo web preview](http://127.0.0.1:4207/). Use npm start inside mobile for Metro. The signed release corresponds to tag android-v0.2.9. Current main includes later integration and dependency changes. No signing keys are in Git.

### Configuration

No mandatory environment variables. Optionally copy [.env.example](.env.example) to .env for GOOGLE_CLIENT_ID, a Google web client ID with the exact local browser origin authorized. No client secret is used. Set FUELSOS_PORT in the shell for web or PORT for Expo preview. TEST_LOCAL_AUTH=1 enables checks.mjs against a running preview on 4207. Local Copilot can use Ollama with llama3.2:3b on loopback and Tesseract on PATH. Both are optional. Hosted diagnosis uses keywords. Leaflet needs no Google Maps key. Public OpenStreetMap tiles require connectivity and reveal the viewed area to the tile host. Respect the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/).

## Technology and source map

| Area | Implementation |
| --- | --- |
| Web | JavaScript ES modules, React 19, React DOM, CSS, Lucide React, Framer Motion and SVG. src/ holds shared forms, accounts, maps and catalogue |
| City | Three.js, local GLBs, WebP and custom lighting. lab/v4/ supplies the entry and experience, lab/v5/ supplies the city and fleet, lab/v6/ adds branding, Copilot and protected cases |
| Maps | Leaflet, OpenStreetMap tiles and browser geolocation. Coordinates and a fictional town have separate views |
| Server | Node HTTP, node:sqlite, node:crypto, jose. app.js routes, api.js manages identity and transactions, operations.js, jobs.js, admin.js and matching.js run the workflows |
| Hosting | esbuild, lab/preview.js, lab/vercel.js and lab/v6/hosted.js. One temporary SQLite database and case store per warm function instance |
| Android | mobile/ contains Expo SDK 58, React Native 0.88, WebView, SVG, Animated, Safe Area, system UI, location, notifications, SecureStore and local authentication |
| Checks | Node test runner and strict assertions, Expo ESLint, dependency checks and release verification. public/ and generated_images/ contain assets. docs/ holds design and verification notes |

## Limits and next steps

Hosted accounts or cases can disappear between requests. Local SQLite persists across restarts, while Copilot cases do not. Prices and travel times are illustrative. Tracking uses interpolation and polling. A map point is not a road route. There is no real emergency response, payment rail or fuel operation. Priorities are durable hosted storage, cross-instance coordination, stronger abuse controls, physical Android tests, accessible field trials and validated routing. Any real service would require separate permissions, safety review and operational partners.
