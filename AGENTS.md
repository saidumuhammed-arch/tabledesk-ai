---
description: TableDesk AI master spec — Light-Mode 3-in-1 FOH OS, Firebase Spark (tabledesk-58a36), 9-tab Google Sheets CRM, and 5-loop AI Agent.
---

# TableDesk AI — Master Spec

## Stack & Hard Constraints ($0/Month Spark)
- Hosting: Firebase Hosting (`https://tabledesk-58a36.web.app`), Auth (Google popup + Email/Password), Firestore `(default)` in `asia-southeast1`, JS SDK v13.5.1.
- Forbidden: Cloud Functions, Firestore TTL, SMS/Email-link auth, paid LLM APIs, dark-mode primary canvas, NRIC/FIN fields.

## Latest UX Architecture (`index.html` / `tabledesk_ai.html`)
- **Public SaaS Site:** Dual-mode `+ Create Restaurant` & `Existing Owner Sign In`, Veranda 42 demo, SGD pricing, PDPA Section 26 disclosure, and **Quandoo (31 Dec 2026 closure)** migration callout.
- **Direct Booking (`/?book=`):** Mobile-first form, honeypot, unticked `marketingOptIn` checkbox, `TD-XXXX` code, optional `sheetWebAppUrl` mirror.
- **Host-Stand OS (3 Clean Tabs):** `Floor & Waitlist`, `Agent Feed`, and `Ops, CRM & Logs` (14-column Google Sheets CSV export).
- **Hidden Admin/Setup Drawer:** Houses `ingestKey`, `sheetWebAppUrl`, `Agent_Config`, `Quarantine`, Shawl count, and Signature/PIN controls away from host rush-hour clutter.
- **View-Locked Chatbot:** Sales mode on homepage, Diner mode on `/?book=`, Host Copilot inside OS (no raw 4-mode switcher exposed to diners/hosts).

## Google Sheets CRM Contract (`TableDesk — Customer CRM`)
- Preserve `Dashboard` formulas and all 9 tabs: `Dashboard`, `Customers`, `Reservations`, `WalkIns`, `Quarantine`, `MissedCalls`, `Agent_Config`, `Agent_Outbox`, `Agent_Logs`.
