# TableDesk AI — Site Architecture & Loop Goals (`SITE.md`)

> Canonical sitemap, contracts, and optimization goals for Google Stitch (`stitch-loop` skill) and Google Labs **Stitch Loop** (post-launch product agent).

## Repository & Hosting
- **GitHub Repo:** `https://github.com/saidumuhammed-arch/tabledesk-ai`
- **Live Interactive Demo (GitHub Pages):** `https://saidumuhammed-arch.github.io/tabledesk-ai/`
- **Direct `$0` Booking Demo:** `https://saidumuhammed-arch.github.io/tabledesk-ai/?book=veranda42`
- **Target Production Host:** Firebase Spark `$0/month` (`tabledesk-58a36`, `asia-southeast1`), 9-tab Google Sheets CRM (`google-apps-script/`).

## Views & Routes (Single-File SPA in `index.html`)
1. **Public SaaS Homepage (`#landingView`, `/`):**
   - Amber urgency bar: **Quandoo Closure Alert (31 Dec 2026 · Zero-NRIC PDPA 1 Jan 2027)** + `1-Click CSV Migration →` (`#migrationModal`).
   - Sticky light-mode navigation (`Migration`, `Pricing`, `PDPA & Security`, `Launch Live Demo (Veranda 42)`, `+ Create Restaurant`).
   - Deep-teal Hero + Dual-Mode Auth Card (`+ Create Restaurant` / `Existing Owner Sign In` + Google Popup Ready).
   - Pricing (`S$79 / outlet / month` + 3-tier breakdown), Compliance (PDPA Section 26 cross-border disclosure), and Footer (`founders@tabledesk.sg · dpo@tabledesk.sg`).
   - Floating Chatbot locked to **`TableDesk Sales AI` (`Locked · Sales Mode`)**.

2. **Host-Stand OS (`#hostOsView`, 3 Clean Tabs Only):**
   - **`1. Floor & Waitlist`:** Offline Host Action Copilot bar (1-tap confirm + NRIC block), left queue (`Bookings` / `Walk-Ins` / `Smart Paste` / `CSV`), 14-table / 58-seat 2D floor plan (`T1–T5`, `B1–B4`, `P1–P5`) with drag/snap/stamp/merge/split/clear, zone balancer, and turn timers.
   - **`2. Agent Feed`:** 4 KPI cards, 5-loop simulator bar (`Missed Call`, `Drift Email`, `45-Day Win-Back`, `Pitch Rush`, `9:00 PM Briefing`), filter pills (`Pending`, `Approved`, `Dismissed`, `All`), and human-in-the-loop editable WhatsApp drafts.
   - **`3. Ops, CRM & Logs`:** PIN-locked Cashier Alerts (`Host 1111` blocked; `Cashier 2222` / `Manager 9999`), Shift Handover Summary, 14-column Google Sheets CSV Export, Kitchen Dietary & Cake Watchlist, deduplicated Unified Guest CRM, and append-only Audit Log (SGT).
   - **Hidden Admin & Setup Drawer (`⚙️ Setup`):** Firebase Spark status, `Agent_Config`, 24+ char `ingestKey`, validated Apps Script `/exec` URL, dynamic Quarantine Queue, Shawl Counter, Shift Checklist & Digital Signature canvas, **Loop Signals (PII-free metrics export)**, and `#resetModal`.
   - Floating Chatbot locked to **`Host Copilot` (`Locked · Offline Ready`)**.

3. **Direct `$0` Booking (`#bookingView`, `/?book=<slug>`):**
   - Side-by-side inline **Diner Concierge** chat (auto-fills pax, 12h/24h time, dietary notes) + mobile-first reservation form.
   - Honeypot spam trap (`#bkHp`), unticked PDPA/DNC `marketingOptIn` checkbox (`#bkOptIn`), `TD-XXXX` confirmation code, WhatsApp confirm link, manager escalation above `maxPartyAuto`.
   - Floating Chatbot locked to **`Diner Concierge` (`Locked · Direct Booking`)**.

## Telemetry & Privacy Contract (`window.TableDeskMetrics`)
All Stitch Loop instrumentation is **strictly PII-free** (zero names, phones, emails, NRIC/FIN, or free-text notes). Events persist locally in `localStorage["tabledesk_metrics_v1"]` and broadcast via `CustomEvent("tabledesk:metric", { detail })` for seamless external collection:
- `page_view` (`view`: `landing` | `booking` | `os`)
- `demo_launched`
- `migration_modal_opened`, `migration_completed`
- `booking_concierge_prefill` (`pax`)
- `booking_form_started`
- `booking_submitted` (`pax`, `needsManager`, `optIn`, `durationMs`)
- `os_tab_switch` (`tab`: `floor` | `agent` | `ops`)
- `table_seated`, `table_merged`, `table_split`
- `copilot_command` (`source`: `bar` | `chat`, `blockedNric`)
- `agent_action_approved`, `agent_action_dismissed`
- `admin_drawer_opened`, `offline_toggled`, `pdpa_nric_blocked`

## Stitch Loop Optimization Goals
1. **Booking Conversion (`/?book=`):** Increase `booking_submitted / booking_page_views` and cut median `durationMs` below `35s` on `390px` mobile.
2. **Accessibility (`WCAG AA`):** Keyboard focus rings, contrast ≥4.5:1 on light-mode surfaces, ARIA labels on icon buttons/drawers/modals, Escape-key modal close.
3. **Security & PDPA:** Zero NRIC/FIN acceptance, unticked default consent, `firestore.rules` audited `≥4/5`, Apps Script URL strictly allowlisted.
4. **Latency & Offline Resilience:** Zero JS runtime errors, zero local 404s, subpath-safe `sw.js` shell caching.
