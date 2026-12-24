---
name: verify-and-deploy
description: Verifies TableDesk on http://localhost:8000 (desktop + 390px mobile) with zero console errors and deploys via standalone firebase CLI.
disable-slash-command: false
---

1. Serve `~/Desktop/tabledesk` over HTTP (`python3 -m http.server 8000`).
2. Check 3-tab Host OS, hidden Admin/Setup drawer, view-locked chatbot, Quandoo banner, and `/?book=` unticked PDPA checkbox at desktop and `390px` mobile.
3. Deploy using standalone `firebase` CLI: `firebase deploy --only hosting,firestore:rules,firestore:indexes --project tabledesk-58a36`.
