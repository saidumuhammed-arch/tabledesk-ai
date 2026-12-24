/**
 * TableDesk AI — 5-Loop Orchestrator & Triggers (Orchestrator.gs)
 *
 * Run ONCE in Apps Script after deploying `tabledesk-58a36`:
 *   - installTriggers()
 *   - installAiAgentTriggers()
 *
 * Uses LockService + SpreadsheetApp.flush() across every scheduled loop.
 */

function installTriggers() {
  ensureSchema_();
  const triggers = ScriptApp.getProjectTriggers();
  const existing = triggers.map((t) => t.getHandlerFunction());
  if (existing.indexOf("ingestChannelEmailsLoop") === -1) {
    ScriptApp.newTrigger("ingestChannelEmailsLoop").timeBased().everyMinutes(5).create();
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  appendLog_(ss, "install_triggers", "local-agent", "INSTALLED", 1.0, "Installed 5-min channel ingestion trigger.");
  SpreadsheetApp.flush();
}

function installAiAgentTriggers() {
  ensureSchema_();
  const triggers = ScriptApp.getProjectTriggers();
  const existing = triggers.map((t) => t.getHandlerFunction());

  if (existing.indexOf("runWinBackLoop") === -1) {
    ScriptApp.newTrigger("runWinBackLoop").timeBased().everyDays(1).atHour(10).create();
  }
  if (existing.indexOf("sendDailyManagerBriefingLoop") === -1) {
    ScriptApp.newTrigger("sendDailyManagerBriefingLoop").timeBased().everyDays(1).atHour(21).create();
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  appendLog_(ss, "install_ai_triggers", "local-agent", "INSTALLED", 1.0, "Installed 10 AM Win-Back & 9 PM SGT Manager Briefing triggers.");
  SpreadsheetApp.flush();
}

/**
 * Loop 1: Scans Gmail for Chope, Oddle, Quandoo (pre-closure), TableCheck, SevenRooms emails.
 * Unparseable / drifted layouts go safely into `Quarantine` (never silently dropped!).
 */
function ingestChannelEmailsLoop() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const ss = ensureSchema_();
    const cfg = getConfigMap_(ss);
    const query = 'is:unread (from:chope OR from:oddle OR from:quandoo OR from:tablecheck OR from:sevenrooms OR subject:"reservation")';
    const threads = GmailApp.search(query, 0, 15);
    let processed = 0;

    threads.forEach((thread) => {
      const msg = thread.getMessages().slice(-1)[0];
      if (!msg) return;
      const subject = String(msg.getSubject() || "");
      const body = String(msg.getPlainBody() || "").slice(0, 2000);
      if (containsNric_(subject) || containsNric_(body)) {
        appendLog_(ss, "email_ingest", "guardrail", "BLOCKED_NRIC", 1.0, "Skipped email matching NRIC/FIN pattern.");
        thread.markRead();
        return;
      }

      const parsed = parseReservationTextWithFallback_(subject + "\n" + body, cfg);
      const source = /chope/i.test(subject + msg.getFrom()) ? "Chope"
        : /oddle/i.test(subject + msg.getFrom()) ? "Oddle"
        : /quandoo/i.test(subject + msg.getFrom()) ? "Quandoo"
        : /tablecheck/i.test(subject + msg.getFrom()) ? "TableCheck"
        : /sevenrooms/i.test(subject + msg.getFrom()) ? "SevenRooms"
        : "Email Channel";

      if (parsed.confidence >= 0.80 && parsed.booking.pax > 0) {
        const rid = "CH-" + Date.now().toString().slice(-5) + processed;
        ss.getSheetByName(SHEET_TABS.RESERVATIONS).appendRow([
          rid, sgtDate_(), parsed.booking.time, parsed.booking.guest,
          parsed.booking.phone, parsed.booking.pax, source, "confirmed",
          (parsed.booking.tags || []).join("; "), parsed.booking.notes, "NO", sgtTimestamp_()
        ]);
        upsertCustomerRow_(ss, {
          guest: parsed.booking.guest, phone: parsed.booking.phone,
          source: source, tags: parsed.booking.tags, notes: parsed.booking.notes,
          marketingOptIn: false
        });
        appendLog_(ss, "email_ingest", parsed.model, "BOOKED", parsed.confidence, rid + " from " + source);
      } else {
        const qid = "QR-" + Date.now().toString().slice(-5) + processed;
        ss.getSheetByName(SHEET_TABS.QUARANTINE).appendRow([
          qid, sgtTimestamp_(), source, scrubPii_(subject).slice(0, 120),
          scrubPii_(body).slice(0, 500), JSON.stringify(parsed.booking),
          parsed.confidence, "PENDING"
        ]);
        appendLog_(ss, "email_ingest", parsed.model, "QUARANTINED", parsed.confidence, qid + " drifted template from " + source);
      }
      thread.markRead();
      processed++;
    });

    SpreadsheetApp.flush();
    return processed;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Loop 4: Missed-call CRM matcher & transactional DNC-safe WhatsApp draft.
 */
function handleMissedCallLoop_(ss, cfg, rawPhone) {
  const phone = normalizeSgPhone_(rawPhone);
  const custSh = ss.getSheetByName(SHEET_TABS.CUSTOMERS);
  let matched = null;

  if (phone && custSh.getLastRow() >= 2) {
    const rows = custSh.getRange(2, 1, custSh.getLastRow() - 1, 14).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (normalizeSgPhone_(rows[i][2]) === phone) {
        matched = { id: rows[i][0], name: rows[i][1], visits: Number(rows[i][4] || 0), tags: rows[i][11] };
        break;
      }
    }
  }

  const venue = cfg.RestaurantName || "Veranda 42 Bistro & Bar";
  const oid = "AI-MC-" + Date.now().toString().slice(-4);
  const cid = "MC-" + Date.now().toString().slice(-5);
  const greet = matched ? "Hi " + matched.name : "Hi there";
  const draft = greet + ", sorry we missed your call at " + venue +
    " during service! Reply with your party size & time, or book directly at $0 fee: https://tabledesk-58a36.web.app/?book=veranda42";

  ss.getSheetByName(SHEET_TABS.AGENT_OUTBOX).appendRow([
    oid, sgtTimestamp_(), "Loop 4 · Missed-Call Recovery", "missed",
    matched ? matched.name : phone, phone, matched ? 0.97 : 0.93,
    "Transactional DNC-Safe", "PENDING", draft,
    matched ? ("Returning guest (" + matched.visits + " visits)") : "New caller"
  ]);

  ss.getSheetByName(SHEET_TABS.MISSED_CALLS).appendRow([
    cid, sgtTimestamp_(), phone, matched ? matched.id : "",
    matched ? matched.name : "Unknown", matched ? matched.visits : 0, oid, "DRAFTED"
  ]);

  appendLog_(ss, "missed_call_loop", "local-agent", "DRAFTED_WA", matched ? 0.97 : 0.93, cid + " -> " + oid);
  return { callId: cid, outboxId: oid, matched: Boolean(matched) };
}

/**
 * Loop 4b: 45-Day Win-Back Scan — strictly PDPA/DNC safe (`MarketingOptIn = YES` and `NoShowCount = 0`).
 */
function runWinBackLoop() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const ss = ensureSchema_();
    const cfg = getConfigMap_(ss);
    const lapsedDays = parseInt(cfg.LapsedDays || "45", 10) || 45;
    const cutoff = Date.now() - lapsedDays * 86400000;
    const custSh = ss.getSheetByName(SHEET_TABS.CUSTOMERS);
    const outboxSh = ss.getSheetByName(SHEET_TABS.AGENT_OUTBOX);
    if (custSh.getLastRow() < 2) return 0;

    const existingDrafts = outboxSh.getLastRow() >= 2
      ? outboxSh.getRange(2, 1, outboxSh.getLastRow() - 1, 9).getValues()
      : [];

    const rows = custSh.getRange(2, 1, custSh.getLastRow() - 1, 14).getValues();
    let queued = 0;
    let skipped = 0;

    rows.forEach((r) => {
      const name = String(r[1] || "Guest");
      const phone = normalizeSgPhone_(r[2]);
      const noShows = Number(r[5] || 0);
      const lastVisit = new Date(r[7]).getTime();
      const optIn = String(r[9] || "NO").toUpperCase() === "YES";

      if (!optIn || noShows > 0 || !phone || !lastVisit || lastVisit > cutoff) {
        skipped++;
        return;
      }

      const alreadyPending = existingDrafts.some(
        (d) => String(d[3]) === "winback" && normalizeSgPhone_(d[5]) === phone && String(d[8]) === "PENDING"
      );
      if (alreadyPending) return;

      const oid = "AI-WB-" + Date.now().toString().slice(-4) + queued;
      outboxSh.appendRow([
        oid, sgtTimestamp_(), "Loop 4 · " + lapsedDays + "-Day Win-Back", "winback",
        name, phone, 0.94, "Opt-In Verified", "PENDING",
        "Hi " + name + ", we'd love to welcome you back to " + (cfg.RestaurantName || "Veranda 42") +
          "! Reply anytime if you'd like us to hold your favourite table this week.",
        "Last visit " + r[7] + " · MarketingOptIn=YES"
      ]);
      queued++;
    });

    appendLog_(ss, "winback_scan", "local-agent", "GUARDRAIL_PASS", 1.0,
      "Queued " + queued + " opt-in win-backs; skipped " + skipped + " non-opt-in/no-show/recent.");
    SpreadsheetApp.flush();
    return queued;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Loop 5: Daily 9:00 PM SGT Executive Briefing (respects Dashboard formulas).
 */
function sendDailyManagerBriefingLoop() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const ss = ensureSchema_();
    const cfg = getConfigMap_(ss);
    const today = sgtDate_();
    const resSh = ss.getSheetByName(SHEET_TABS.RESERVATIONS);
    const outSh = ss.getSheetByName(SHEET_TABS.AGENT_OUTBOX);

    let todayBookings = 0;
    let todayCovers = 0;
    if (resSh.getLastRow() >= 2) {
      resSh.getRange(2, 1, resSh.getLastRow() - 1, 8).getValues().forEach((r) => {
        if (String(r[1]).slice(0, 10) === today) {
          todayBookings++;
          todayCovers += Number(r[5] || 0);
        }
      });
    }

    let pendingDrafts = 0;
    if (outSh.getLastRow() >= 2) {
      outSh.getRange(2, 9, outSh.getLastRow() - 1, 1).getValues().forEach((r) => {
        if (String(r[0]) === "PENDING") pendingDrafts++;
      });
    }

    const summary = "[TableDesk 9 PM Briefing] " + (cfg.RestaurantName || "Veranda 42") +
      " (" + today + "): " + todayBookings + " reservations (" + todayCovers + " covers), " +
      pendingDrafts + " pending AI drafts awaiting 1-tap WhatsApp approval.";

    const managerEmail = String(cfg.ManagerEmail || "").trim();
    if (managerEmail && managerEmail.indexOf("@") > 0) {
      MailApp.sendEmail(managerEmail, "TableDesk 9 PM SGT Briefing — " + today, summary);
    }

    appendLog_(ss, "manager_briefing", "local-agent", "GENERATED", 1.0, summary);
    SpreadsheetApp.flush();
    return summary;
  } finally {
    lock.releaseLock();
  }
}
