# TableDesk AI — Offline-First Front-of-House OS & 5-Loop Agent

Light-mode, offline-first 3-in-1 Front-of-House OS, **$0-commission direct booking page (`/?book=`)**, and **5-loop autonomous AI agent** built for Singapore independent restaurants (Firebase Spark `$0/mo` + 9-tab Google Sheets CRM).

## Live Demo
- **Homepage & Live Host OS Demo:** https://saidumuhammed-arch.github.io/tabledesk-ai/
- **Direct `$0` Booking Page:** https://saidumuhammed-arch.github.io/tabledesk-ai/?book=veranda42

> Note: The hosted static demo runs entirely in each visitor's browser (`localStorage`) using the **Veranda 42 Bistro & Bar** benchmark dataset (14 tables `T1–T5`, `B1–B4`, `P1–P5` / 58 seats). Zero NRIC/FIN fields are collected.

## Features Included
- **Public SaaS Homepage:** Quandoo Closure Alert (`31 Dec 2026` · Zero-NRIC PDPA `1 Jan 2027`) + 1-Click CSV Migration modal, dual-mode `+ Create Restaurant` / `Existing Owner Sign In`, SGD pricing (`S$79/outlet/mo`), PDPA Section 26 cross-border disclosure.
- **3-Tab Host-Stand OS:**
  1. **Floor & Waitlist:** Offline Host Action Copilot bar (1-tap confirmation + NRIC/FIN guardrail), Bookings / Walk-Ins / Smart Paste / CSV import, 2D drag/snap/stamp floor plan with proper merge/split/clear (`basePax` + `merged_into`), zone balancer, and turn timers (`≥75m` amber, `≥90m` red).
  2. **Agent Feed:** 4 KPI cards, 5-loop simulator bar (`Missed Call`, `Drift Email`, `45-Day Win-Back`, `Pitch Rush`, `9:00 PM Briefing`), filter pills, and editable human-in-the-loop WhatsApp drafts.
  3. **Ops, CRM & Logs:** PIN-locked cashier alerts (`Host 1111` / `Cashier 2222` / `Manager 9999`), Shift Handover Summary, Kitchen Dietary & Cake Watchlist, deduplicated Unified Guest CRM, **14-column Google Sheets CSV export**, and append-only Audit Log (SGT).
- **Hidden Admin & Setup Drawer (`⚙️ Setup`):** Firebase Spark (`tabledesk-58a36`) settings, `Agent_Config`, 24+ char crypto-random `ingestKey`, validated Google Apps Script Web App URL, dynamic Quarantine parser, Shawl counter, Shift Checklist, HTML5 Digital Signature canvas, and Reset Demo.
- **Direct `$0` Booking (`/?book=`):** Side-by-side inline Diner Concierge chat + reservation form with honeypot, unticked `marketingOptIn` checkbox (PDPA/DNC), `TD-XXXX` code, and manager escalation above `maxPartyAuto`.
- **View-Locked Floating Chatbot:** Locked automatically to current view (`Sales Mode` / `Direct Booking` / `Offline Host Copilot`) with zero mode switcher exposed.

## Firebase Hosting & Google Sheets CRM Deployment
```bash
firebase deploy --only hosting,firestore:rules,firestore:indexes --project tabledesk-58a36
```
After deploying, paste the files in `google-apps-script/` (`Code.gs`, `Agent.gs`, `Orchestrator.gs`) into your **TableDesk — Customer CRM** Apps Script project, deploy as a Web App, and run `installTriggers()` and `installAiAgentTriggers()` once.

## Stitch & Stitch Loop Integration
- `.stitch/DESIGN.md`, `.stitch/SITE.md`, and `.stitch/next-prompt.md` are ready for Google Stitch MCP / `stitch-loop`.
- `window.TableDeskMetrics` records strictly **PII-free** funnel, OS, and PDPA-guardrail events (`localStorage["tabledesk_metrics_v1"]` + `CustomEvent("tabledesk:metric")`), inspectable and exportable as JSON from **⚙️ Setup → Loop Signals (PII-Free)**.
