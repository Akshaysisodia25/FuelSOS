# FuelSOS

Yamunanagar roadside assistance simulation. All data used in the public experience is illustrative. No real dispatch or payment.

Use Node 24+ and npm. Run npm install, npm test, npm run build and npm start. Open http://127.0.0.1:4173. Rebuild after source edits.

See PROJECT_PLAN.md for requirements, design and delivery gates. PROGRESS.md records verification.

## Visual assets

Use original generated automotive photography compressed to WebP for cinematic backgrounds. Build original procedural vehicle meshes, buildings and road geometry in Three.js. Reuse geometry, limit pixel ratio, defer WebGL until near the viewport and provide static alternatives for reduced motion or unavailable graphics. Keep assets local.
