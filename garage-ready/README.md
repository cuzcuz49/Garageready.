# Garage Ready 0.1.0 — 918 Technologies

Mobile-first US used-vehicle buyer toolkit. Target repository: https://github.com/918Tech/Garageready. (not synced; Git remote inspection failed certificate validation). This is a new source package, not an edit to the existing README.

## Run
Requires Node.js 20+; no npm dependencies, paid APIs, or accounts.
```sh
npm test
npm start
```
Open http://127.0.0.1:8080 on the host. For a private LAN test on the Lenovo, use `HOST=0.0.0.0 npm start`, then open the host LAN IP and port 8080 on the phone. For installation/offline caching on a phone, serve through HTTPS on a trusted host (localhost is a development exception). Do not expose this development server directly to the public internet; production needs TLS, rate limiting and operational review.

## Workflow
Enter a VIN or manually enter model details. Decode using NHTSA vPIC; model recalls are fetched separately. Verify VIN-specific unresolved recalls with the official NHTSA site. Record 12 inspection items, paste optional OBD-II diagnostic codes, enter repair quote ranges and user-researched comparable price and budget. The app saves one assessment locally and can export it as JSON. Clear the previous assessment before switching to another vehicle. VIN and make/model/year are sent to NHTSA only when requesting the relevant lookups; the server does not persist them. Local storage is not encrypted; exported JSON includes vehicle data.

## Transparent scoring
Each checklist item has a documented weight in public/engine.mjs. Concern index = 100 × weighted loss among observed items / observed weight. Pass = 0, concern = 0.5, fail = 1. Coverage = 100 × observed weight / total weight. No observed items = unknown, not zero risk. Critical findings, unresolved recalls and supplied diagnostic codes produce HOLD; incomplete checks or unverified recall status produce INCOMPLETE. This is a heuristic concern index, not a statistical probability of failure or a certification. An independent inspection is always recommended.

Repair ranges sum the user-entered low/high quotes. Opening offer = max(0, min(comparable value, available budget) − high repair estimate); conditional ceiling uses the low estimate instead. Allow for tax/title/fees outside that budget. No live market price, title history, shop rates, or actual diagnosis supplied. Enter complete repair costs before relying on an offer.

## Evidence
- Node unit and local HTTP integration tests: 14/14 passed. API fixtures are synthetic.
- Live VIN proxy: passed with a public test VIN; see evidence/live-vin.json.
- Live recall proxy: see evidence/live-recalls.json. Failure is surfaced as unknown.
- Mobile browser: blocked by missing Chromium executable; PWA manifest and service worker included but install, offline and UI behavior unverified.
- Direct OBD-II Bluetooth/ELM327 connection: not implemented; manual diagnostic code entry verified in unit tests only. Manufacturer-specific interpretation requires external verification.
- GitHub: repository lookup blocked by TLS validation; no push, no existing files modified.
- No commercial data dependencies or API keys. Official documentation: https://vpic.nhtsa.dot.gov/api/ and https://www.nhtsa.gov/nhtsa-datasets-and-apis.

## Next acceptance step
Run on the Lenovo and open on the S25 Ultra. Verify a known VIN, live model recalls, all controls, offline reload through HTTPS, and export. Then merge this package into a new branch in the existing repo, preserving its history.
© 918 Technologies / Matthew Blake Ward. Proprietary. All rights reserved.

## v0.2.0 upgrade
- Public app direct NHTSA lookup uses official CORS-compatible endpoints; local proxy is fallback. Timestamp/transport displayed. Failed lookups remain unknown.
- New Smart File format `918.garage-ready.smartfile.v1`: stable assessment ID, revision, canonical SHA-256 checksum, validated import/export. A checksum detects changes but is not a digital signature or encryption. Export before replacing an assessment. Secure HTTPS or localhost is required for Web Crypto.
- Confirm repair estimates explicitly before offer generation. Editing repair items invalidates the confirmation. Identity edits with existing assessment evidence require confirmation and clear old vehicle-specific inputs.
- Read-only text/JSON diagnostic code report extraction; no hardware connection claimed. Print or save the assessment via browser print.
- Project-owned Smart Code catalog lives under `.918-smart-storage/` at the repository root. It records source IDs, content revisions, hashes and validation context.
- Live site: https://garage-ready-918.nine1eight.chatgpt.site

## GitHub Pages
The original repository uses Pages from `main`, root folder. The free toolkit lives at `garage-ready/public/` and is linked on the existing product landing page. The manifest, offline cache and icon use project-relative URLs. GitHub Pages cannot execute the Node/Worker proxy; the browser uses official NHTSA endpoints directly and reports unknown on lookup failure. Browser-local assessments on different hosting origins are separate; export/import a Smart File to move them.

## v0.3.0: Ask a Mechanic and AutoEarn
The free toolkit adds a conversational mechanic interface. Reference mode works without an AI download. The optional local AI runs the Apache-2.0 HuggingFaceTB/SmolLM2-360M-Instruct model, pinned to a10cc1512eabd3dde888204e902eca88bddb4951, using Transformers.js 3.7.6 and 4-bit ONNX weights. A first download is about 388 MB plus runtime; browser support, caching, available RAM and connection quality vary. Questions and vehicle context remain on device; the model/runtime providers receive asset download requests, not chat prompts. VIN is excluded from prompt context. Model output is unverified, not a mechanical diagnosis, and may be inaccurate; deterministic safety guidance precedes model inference for critical questions. No remote paid inference or external keys are required. Chat transcript is session-only. Smart Files retain the original assessment format.

The separate AutoEarn merchant profile was built against the existing verified 918-AutoEarn_v1.0.0.zip archive. See [autoearn/README.md](autoearn/README.md) for configuration and acceptance. The existing global AutoEarn service and payout target are unchanged. Neither payment nor affiliate commissions are currently enabled. GitHub Pages hosts only the free buyer toolkit; do not use it to process commerce.

## 918 Pay Square verification bridge
An isolated extension for the saved 918 Pay v0.1.0 server is under [pay-bridge](pay-bridge/README.md). It uses the verified existing $9.99 GarageReady Square link as merchant-account preflight and creates distinct hosted checkout links for automated entitlement. Signed webhook, provider verification, refund revocation, digital file integrity and simulated HTTP delivery tests are included. Public live checkout is intentionally not enabled until a persistent HTTPS merchant host, authorized credentials, sandbox acceptance and payout confirmation are available. No changes to the original AutoEarn payment profile.
