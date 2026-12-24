# TableDesk AI — Design System (`DESIGN.md`)

> Canonical Design DNA extracted from `index.html` for Google Stitch MCP & `stitch-loop` iterations.

## Core Aesthetic & Constraints
- **Mode:** **Strict Light Mode** primary canvas (`#FBFBF9`). Never switch the primary page canvas to dark mode. Deep Teal (`#0B3B3C`) is used solely for accent surfaces (topbars, hero band, brand icon, floating FAB, modal headers, dark buttons).
- **Audience:** Independent Singapore restaurants (15–80 tables) operating on iPad host stands mid-rush and diners booking on mobile (`390px` viewport).
- **Tone:** Calm, utilitarian hospitality clarity — high contrast, crisp badges, zero clutter, zero dark neon aesthetics.
- **Hard Guardrails:** Zero NRIC/FIN fields anywhere, unticked PDPA/DNC marketing consent checkboxes by default, no raw 4-mode chatbot switcher exposed to diners/hosts.

## Color Tokens (`:root`)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg` | `#FBFBF9` | Warm off-white primary canvas |
| `--surface` | `#FFFFFF` | Cards, inputs, modals, drawer cards |
| `--mist` | `#F2F6F5` | Subtle containers, table headers, secondary chips/buttons |
| `--deep-teal` | `#0B3B3C` | Hero band, OS topbar, primary headings, seated table node, FAB, footer |
| `--teal` | `#0D9488` | Primary CTAs, active tabs, user chat bubbles, highlights |
| `--teal-dark` | `#0F766E` | Hover state for primary teal buttons |
| `--mint` | `#2DD4BF` | Subtle dark-surface accent / chatbot status subtitle |
| `--amber` | `#F59E0B` | Action counts, urgency accents, Setup pill, hero CTA |
| `--amber-dark` | `#D97706` | Overdue warning (`≥75m`), VIP border, Quandoo left border |
| `--amber-soft` | `#FEF3C7` | Urgency bar, warning table state, PIN alert banner |
| `--green` | `#15803D` | Approved state, `$0` direct booking badge, opt-in verified |
| `--green-soft` | `#DCFCE7` | Success tag & completed action card background |
| `--red` | `#B91C1C` | Overdue table (`≥90m`), NRIC/PDPA block, destructive actions |
| `--red-soft` | `#FEE2E2` | Danger alert & quarantine left border |
| `--purple` | `#6D28D9` | Merged tables, 45-day win-back loop, audit badges |
| `--purple-soft` | `#EDE9FE` | Merged child table fill & purple badges |
| `--text` | `#132A2B` | Primary body copy |
| `--muted` | `#526667` | Secondary copy, labels, captions |
| `--border` | `#DCE3E2` | Default card and input borders |

## Typography
- **Display / Headings (`h1`–`h4`, brand, KPI values):** `'Plus Jakarta Sans', 'Inter', sans-serif` — weights `700`, `800`, `letter-spacing: -0.02em`.
- **Body / Controls:** `'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` — weights `400`, `500`, `600`, `700`, `line-height: 1.5`.
- **Hero H1:** `clamp(30px, 4.4vw, 48px)`, `line-height: 1.08`.
- **Data / Keys:** Monospace (`ingestKey`, raw quarantine snippets, CSV preview).

## Shape, Elevation & Layout
- **Border Radius:** `--radius: 14px` (cards), `18px` (hero auth card, booking cards, chat drawer), `10px` (buttons, table nodes), `9px` (inputs), `999px` (badges, chips, status pills, FAB).
- **Shadows:** `--shadow-sm: 0 1px 3px rgba(11, 59, 60, 0.06)`, `--shadow-md: 0 16px 36px rgba(11, 59, 60, 0.14)`.
- **Max Container Widths:** `1140px` (public site), `1380px` (Host-Stand OS), `960px` (direct booking two-column wrap).
- **Responsive Breakpoints:**
  - `<= 960px`: Collapse hero, pricing, floor, booking, and 2-col grids to 1 column; hide desktop anchor nav links; KPI grid to 2 columns.
  - `<= 600px` (`390x844` mobile target): Zero horizontal overflow (`scrollWidth <= innerWidth`), OS tabs wrap cleanly without clipping, `Guests *` / `Date *` / `Time *` labels remain single-line, `88px` bottom padding keeps CTAs clear of the floating FAB.

## Floor Plan Visual Semantics
- **Grid:** `20px` snap-to-grid dotted canvas (`#CBD5E1` dots on `#FCFBF8`).
- **Zone Borders (`border-top: 5px solid`):** Sec A Maya/Main (`#0D9488`), Sec B Marcus/Booths (`#D97706`), Sec C Priya/Patio (`#6D28D9`).
- **Table States:** Free (`--mist`), Seated `<75m` (`--deep-teal`), Warning `≥75m` (`--amber-soft` / `--amber-dark`), Overdue `≥90m` (`--red-soft` / `--red`), Merged Child (`--purple-soft` dashed).

## Brand Mark (Inline SVG)
- `56x56` rounded square (`rx="14"`) in `#0B3B3C`, minimalist tabletop + legs in `#FBFBF9`, amber notification dot at `(42, 14)` in `#F59E0B`.
