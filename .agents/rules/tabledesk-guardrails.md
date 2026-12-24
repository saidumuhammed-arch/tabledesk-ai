---
trigger: always_on
description: Enforces COOP auth headers, auth-safe sw.js, Firestore scalar-first rules, Singapore PDPA/DNC, and Apps Script LockService + flush batching.
---

- Keep `Cross-Origin-Opener-Policy: same-origin-allow-popups` in `firebase.json` and `no-cache` on `index.html`, `sw.js`, and `manifest.json`.
- Bypass `/__/auth/`, `/__/firebase/`, `firebaseapp.com`, `googleapis.com`, `accounts.google.com`, and `gstatic.com` in `sw.js`.
- Enforce `limit(100)`/`limit(50)` listeners, append-only `auditLogs`, and `ingestKey` checks after cheap scalar validation.
- Scrub SG phone/email/NRIC before any free-tier Gemini call (`gemini-3.5-flash-lite` with zero-API fallback).
