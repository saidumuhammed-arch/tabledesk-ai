# Next Stitch Loop Prompt (`next-prompt.md`)

Read `.stitch/DESIGN.md`, `.stitch/SITE.md`, `AGENTS.md`, and `index.html`.

## Goal: Improve `/?book=` Mobile Conversion & WCAG Accessibility (Zero Regressions)
Keeping the **strict light-mode palette** (`#FBFBF9` canvas, `#0B3B3C` deep teal, `#0D9488` teal, `#F59E0B` amber), the **3-tab Host-Stand OS**, the **hidden Admin & Setup Drawer**, the **view-locked floating chatbot**, and **zero NRIC/FIN / unticked PDPA checkbox** rules intact:

1. **Keyboard & Focus Accessibility:**
   - Add visible `:focus-visible` outlines (`3px solid #0D9488`, `outline-offset: 2px`) across buttons, tabs, chips, and table nodes.
   - Allow closing open modals (`#migrationModal`, `#pinModal`, `#resetModal`, `#missedCallModal`, `#briefingModal`, `#tableModal`), `#adminDrawer`, and `#tdChatDrawer` via the `Escape` key.
   - Add `role="dialog" aria-modal="true"` on modals and `aria-live="polite"` on `#toastWrap` and `#bkDone`.
2. **`/?book=` Mobile (`390x844`) Conversion Polish:**
   - Measure `booking_form_started` → `booking_submitted` using `window.TableDeskMetrics.summary()`.
   - Make the direct reservation form appear **above** the inline Diner Concierge chat card on narrow mobile screens (`<= 960px`) so mobile diners can book in one scroll without passing the chat box first.
   - Keep `Guests *`, `Date *`, `Time *` labels on one line and maintain `>= 52px` clearance above the floating chatbot button.
3. **Verification Checklist:**
   - Confirm zero console errors and zero local 404s on `index.html` (desktop `1280x800` and mobile `390x844`).
   - Confirm `window.TableDeskMetrics.summary()` reports zero PII keys and accurately tracks `booking_submitted / booking_page_views`.
   - Update `.stitch/next-prompt.md` with the next highest-impact loop (e.g., Host-Stand iPad touch targets `>= 44x44px` during rush hour).
