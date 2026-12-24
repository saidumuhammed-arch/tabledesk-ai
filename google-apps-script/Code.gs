/**
 * TableDesk AI — Google Apps Script Backend (Code.gs)
 * 9-Tab `TableDesk — Customer CRM` Contract (Singapore Spark $0/month)
 *
 * Tabs preserved verbatim:
 *   1. Dashboard     (formulas preserved — never cleared or overwritten!)
 *   2. Customers     (14-column CRM deduplicated by +65 PhoneSG)
 *   3. Reservations
 *   4. WalkIns
 *   5. Quarantine    (broken/drifted channel emails awaiting recovery)
 *   6. MissedCalls
 *   7. Agent_Config  (key-value no-code config)
 *   8. Agent_Outbox  (human-in-the-loop WhatsApp drafts)
 *   9. Agent_Logs    (append-only immutable audit log, Asia/Singapore SGT)
 */

const TZ_SGT = "Asia/Singapore";
const NRIC_RE = /\b[STFGM]\d{7}[A-Z]\b/i;

const SHEET_TABS = {
  DASHBOARD: "Dashboard",
  CUSTOMERS: "Customers",
  RESERVATIONS: "Reservations",
  WALKINS: "WalkIns",
  QUARANTINE: "Quarantine",
  MISSED_CALLS: "MissedCalls",
  AGENT_CONFIG: "Agent_Config",
  AGENT_OUTBOX: "Agent_Outbox",
  AGENT_LOGS: "Agent_Logs"
};

const HEADERS = {
  Customers: [
    "CustomerID", "FullName", "PhoneSG", "Email", "VisitCount", "NoShowCount",
    "FirstVisit", "LastVisit", "LastSource", "MarketingOptIn", "OptInUpdatedAt",
    "Tags", "DietaryNotes", "ContactResourceName"
  ],
  Reservations: [
    "ReservationID", "DateSGT", "TimeSGT", "GuestName", "PhoneSG", "Pax",
    "Source", "Status", "Tags", "Notes", "MarketingOptIn", "CreatedAtSGT"
  ],
  WalkIns: [
    "WalkInID", "DateSGT", "TimeSGT", "GuestName", "PhoneSG", "Pax",
    "EstWaitMins", "Status", "Notes"
  ],
  Quarantine: [
    "QuarantineID", "ReceivedAtSGT", "Source", "Subject", "RawSnippetScrubbed",
    "ParsedJSON", "Confidence", "Status"
  ],
  MissedCalls: [
    "CallID", "TimestampSGT", "CallerPhoneSG", "MatchedCustomerID",
    "MatchedGuestName", "VisitCount", "OutboxID", "Status"
  ],
  Agent_Config: ["Key", "Value", "Description"],
  Agent_Outbox: [
    "OutboxID", "CreatedAtSGT", "LoopName", "Type", "GuestName", "PhoneSG",
    "Confidence", "DNCStatus", "Status", "DraftMessage", "Meta"
  ],
  Agent_Logs: [
    "TimestampSGT", "ToolOrEvent", "Model", "Decision", "Confidence", "Details"
  ]
};

/**
 * Ensures all 9 tabs exist with expected headers while preserving Dashboard formulas.
 */
function ensureSchema_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // Preserve Dashboard formulas if sheet exists; only create header shell if missing
  if (!ss.getSheetByName(SHEET_TABS.DASHBOARD)) {
    const dash = ss.insertSheet(SHEET_TABS.DASHBOARD, 0);
    dash.getRange("A1:B1").setValues([["TableDesk — Customer CRM Dashboard", "Live Formula Summary"]]);
    dash.getRange("A3:B10").setValues([
      ["Total Unique Customers", "=MAX(0,COUNTA(Customers!A:A)-1)"],
      ["Opt-In Customers (DNC-Safe)", '=COUNTIF(Customers!J:J,"YES")'],
      ["Total Reservations", "=MAX(0,COUNTA(Reservations!A:A)-1)"],
      ["Total Booked Covers", "=SUM(Reservations!F2:F)"],
      ["Queued Walk-Ins", '=COUNTIF(WalkIns!H:H,"waiting")'],
      ["Quarantined Emails", '=COUNTIF(Quarantine!H:H,"PENDING")'],
      ["Missed Calls Logged", "=MAX(0,COUNTA(MissedCalls!A:A)-1)"],
      ["Pending AI Outbox Drafts", '=COUNTIF(Agent_Outbox!I:I,"PENDING")']
    ]);
  }

  Object.keys(HEADERS).forEach((name) => {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.getRange(1, 1, 1, HEADERS[name].length).setValues([HEADERS[name]]);
      sh.setFrozenRows(1);
    } else if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, HEADERS[name].length).setValues([HEADERS[name]]);
      sh.setFrozenRows(1);
    }
  });

  seedDefaultAgentConfig_(ss);
  return ss;
}

function seedDefaultAgentConfig_(ss) {
  const sh = ss.getSheetByName(SHEET_TABS.AGENT_CONFIG);
  if (!sh || sh.getLastRow() > 1) return;
  const rows = [
    ["RestaurantName", "Veranda 42 Bistro & Bar", "Public venue display name"],
    ["Address", "42 Joo Chiat Place, Singapore 427766", "Venue address"],
    ["OperatingHours", "Tue–Sun 11:30–14:30 & 17:30–22:30 (Closed Mon)", "Used by Diner Concierge"],
    ["MaxPartyAuto", "8", "Parties above this escalate to Manager"],
    ["TotalSeatsCap", "58", "Maximum simultaneous covers"],
    ["LapsedDays", "45", "Win-back scan threshold in days"],
    ["ReviewLink", "https://g.page/r/veranda42-sg/review", "Post-dining Google review URL"],
    ["GeminiModel", "gemini-3.5-flash-lite", "Free-tier model (falls back to zero-API parser)"],
    ["IngestKey", "td-sync-42joochiat-v42-9x7m2k8p4", "Shared 24+ char key matching Firebase venue secrets/ingest"],
    ["ManagerEmail", "", "Recipient for daily 9 PM SGT briefing"]
  ];
  sh.getRange(2, 1, rows.length, 3).setValues(rows);
}

function getConfigMap_(ss) {
  const sh = (ss || ensureSchema_()).getSheetByName(SHEET_TABS.AGENT_CONFIG);
  const map = {};
  if (!sh || sh.getLastRow() < 2) return map;
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  vals.forEach(([k, v]) => {
    if (String(k || "").trim()) map[String(k).trim()] = String(v ?? "").trim();
  });
  return map;
}

function sgtDate_() {
  return Utilities.formatDate(new Date(), TZ_SGT, "yyyy-MM-dd");
}

function sgtTimestamp_() {
  return Utilities.formatDate(new Date(), TZ_SGT, "yyyy-MM-dd HH:mm:ss 'SGT'");
}

function normalizeSgPhone_(raw) {
  const d = String(raw || "").replace(/[^\d+]/g, "");
  if (!d) return "";
  if (/^\+65[3689]\d{7}$/.test(d)) return d;
  if (/^65[3689]\d{7}$/.test(d)) return "+" + d;
  if (/^[3689]\d{7}$/.test(d)) return "+65" + d;
  return d;
}

function scrubPii_(text) {
  return String(text || "")
    .replace(NRIC_RE, "[REDACTED_ID]")
    .replace(/(\+?65[\s\-]?)?[3689]\d{3}[\s\-]?\d{4}/g, "[REDACTED_PHONE]")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]");
}

function containsNric_(text) {
  return NRIC_RE.test(String(text || ""));
}

function appendLog_(ss, tool, model, decision, confidence, details) {
  const sh = ss.getSheetByName(SHEET_TABS.AGENT_LOGS);
  if (!sh) return;
  sh.appendRow([
    sgtTimestamp_(),
    String(tool || "system"),
    String(model || "local-agent"),
    String(decision || "OK"),
    Number(confidence || 0).toFixed(2),
    scrubPii_(String(details || "")).slice(0, 500)
  ]);
}

function upsertCustomerRow_(ss, data) {
  const sh = ss.getSheetByName(SHEET_TABS.CUSTOMERS);
  const phone = normalizeSgPhone_(data.phone);
  const today = sgtDate_();
  const lastRow = sh.getLastRow();

  if (phone && lastRow >= 2) {
    const rows = sh.getRange(2, 1, lastRow - 1, 14).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (normalizeSgPhone_(rows[i][2]) === phone) {
        const rowNum = i + 2;
        const visits = Number(rows[i][4] || 0) + 1;
        const existingOptIn = String(rows[i][9] || "NO").toUpperCase() === "YES";
        const newOptIn = existingOptIn || Boolean(data.marketingOptIn);
        const existingTags = String(rows[i][11] || "").split(";").map((t) => t.trim()).filter(Boolean);
        const mergedTags = Array.from(new Set(existingTags.concat(data.tags || []))).join("; ");

        sh.getRange(rowNum, 5).setValue(visits);
        sh.getRange(rowNum, 8).setValue(today);
        sh.getRange(rowNum, 9).setValue(String(data.source || rows[i][8] || "Direct Website"));
        sh.getRange(rowNum, 10).setValue(newOptIn ? "YES" : "NO");
        if (data.marketingOptIn && !existingOptIn) sh.getRange(rowNum, 11).setValue(today);
        sh.getRange(rowNum, 12).setValue(mergedTags);
        if (data.notes) sh.getRange(rowNum, 13).setValue(scrubPii_(data.notes).slice(0, 240));
        return rows[i][0];
      }
    }
  }

  const cid = "C-" + Date.now().toString().slice(-6);
  sh.appendRow([
    cid,
    scrubPii_(data.guest || "Guest").slice(0, 80),
    phone,
    String(data.email || ""),
    1,
    0,
    today,
    today,
    String(data.source || "Direct Website"),
    data.marketingOptIn ? "YES" : "NO",
    data.marketingOptIn ? today : "",
    (data.tags || []).join("; "),
    scrubPii_(data.notes || "").slice(0, 240),
    ""
  ]);
  return cid;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Health check endpoint (returns no PII or secrets).
 */
function doGet() {
  const ss = ensureSchema_();
  const cfg = getConfigMap_(ss);
  return jsonOut_({
    ok: true,
    service: "TableDesk — Customer CRM",
    restaurant: cfg.RestaurantName || "Veranda 42 Bistro & Bar",
    tabs: Object.values(SHEET_TABS),
    timestamp: sgtTimestamp_()
  });
}

/**
 * Main webhook entrypoint for TableDesk direct bookings, missed calls,
 * quarantined emails, and Tier-2 PDPA-scrubbed chat escalation.
 * Protected by LockService + ingestKey + SpreadsheetApp.flush().
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonOut_({ ok: false, error: "busy_retry" });
  }

  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const payload = JSON.parse(raw);
    const ss = ensureSchema_();
    const cfg = getConfigMap_(ss);

    // Handle public Tier-2 chatbot request (PDPA-scrubbed, no sheet secrets returned)
    if (payload.type === "chat") {
      const msg = scrubPii_(String(payload.message || "")).slice(0, 400);
      if (containsNric_(payload.message || "")) {
        return jsonOut_({
          ok: false,
          reply: "Singapore PDPA Notice: Please do not share NRIC/FIN numbers.",
          model: "pdpa-guardrail"
        });
      }
      const res = handleAgentChat_(msg, String(payload.mode || "sales"), cfg);
      appendLog_(ss, "webapp_chat", res.model, "REPLIED", res.confidence, "Mode=" + (payload.mode || "sales"));
      SpreadsheetApp.flush();
      return jsonOut_({ ok: true, reply: res.reply, model: res.model });
    }

    // All mutating writes require matching ingestKey
    const expectedKey = String(cfg.IngestKey || "").trim();
    const providedKey = String(payload.ingestKey || "").trim();
    if (!expectedKey || providedKey !== expectedKey) {
      appendLog_(ss, "dopost_auth", "guardrail", "REJECTED_KEY", 1.0, "Invalid or missing ingestKey.");
      SpreadsheetApp.flush();
      return jsonOut_({ ok: false, error: "unauthorized_ingest_key" });
    }

    // PDPA hard block on NRIC/FIN
    if (containsNric_(payload.guest) || containsNric_(payload.notes) || containsNric_(payload.rawBody)) {
      appendLog_(ss, "dopost_pdpa", "guardrail", "BLOCKED_NRIC", 1.0, "Rejected payload containing NRIC/FIN pattern.");
      SpreadsheetApp.flush();
      return jsonOut_({ ok: false, error: "pdpa_nric_blocked" });
    }

    const type = String(payload.type || "booking").toLowerCase();

    if (type === "booking" || type === "reservation") {
      const code = String(payload.id || ("TD-" + Math.floor(1000 + Math.random() * 9000)));
      const pax = Math.min(Math.max(parseInt(payload.pax, 10) || 2, 1), 40);
      const maxAuto = parseInt(cfg.MaxPartyAuto || "8", 10) || 8;
      const status = pax > maxAuto ? "pending_manager" : String(payload.status || "confirmed");
      const phone = normalizeSgPhone_(payload.phone);
      const tags = Array.isArray(payload.tags) ? payload.tags : [];
      const optIn = Boolean(payload.marketingOptIn);

      ss.getSheetByName(SHEET_TABS.RESERVATIONS).appendRow([
        code,
        String(payload.date || sgtDate_()),
        String(payload.time || "19:30"),
        scrubPii_(payload.guest || "Guest").slice(0, 80),
        phone,
        pax,
        String(payload.source || "Direct Website"),
        status,
        tags.join("; "),
        scrubPii_(payload.notes || "").slice(0, 240),
        optIn ? "YES" : "NO",
        sgtTimestamp_()
      ]);

      upsertCustomerRow_(ss, {
        guest: payload.guest,
        phone: phone,
        email: payload.email,
        source: payload.source || "Direct Website",
        tags: tags,
        notes: payload.notes,
        marketingOptIn: optIn
      });

      queueBookingConfirmationOutbox_(ss, cfg, {
        code: code,
        guest: payload.guest || "Guest",
        phone: phone,
        pax: pax,
        time: payload.time || "19:30",
        optIn: optIn,
        needsManager: pax > maxAuto
      });

      appendLog_(ss, "dopost_booking", "local-agent", status.toUpperCase(), 1.0, code + " (" + pax + "p) OptIn=" + (optIn ? "YES" : "NO"));
      SpreadsheetApp.flush();
      return jsonOut_({ ok: true, id: code, status: status });
    }

    if (type === "walkin") {
      const wid = String(payload.id || ("W-" + Date.now().toString().slice(-5)));
      ss.getSheetByName(SHEET_TABS.WALKINS).appendRow([
        wid, sgtDate_(), Utilities.formatDate(new Date(), TZ_SGT, "HH:mm"),
        scrubPii_(payload.guest || "Walk-In").slice(0, 80),
        normalizeSgPhone_(payload.phone),
        Math.min(Math.max(parseInt(payload.pax, 10) || 2, 1), 20),
        parseInt(payload.wait || "15", 10) || 15,
        "waiting",
        scrubPii_(payload.notes || "").slice(0, 200)
      ]);
      appendLog_(ss, "dopost_walkin", "local-agent", "QUEUED", 1.0, wid);
      SpreadsheetApp.flush();
      return jsonOut_({ ok: true, id: wid });
    }

    if (type === "missed_call") {
      const out = handleMissedCallLoop_(ss, cfg, payload.phone);
      SpreadsheetApp.flush();
      return jsonOut_({ ok: true, result: out });
    }

    if (type === "quarantine") {
      const parsed = parseReservationTextWithFallback_(payload.rawBody || payload.subject || "", cfg);
      const qid = "QR-" + Date.now().toString().slice(-5);
      ss.getSheetByName(SHEET_TABS.QUARANTINE).appendRow([
        qid,
        sgtTimestamp_(),
        String(payload.source || "Email Channel"),
        scrubPii_(payload.subject || "").slice(0, 120),
        scrubPii_(payload.rawBody || "").slice(0, 500),
        JSON.stringify(parsed.booking),
        parsed.confidence,
        "PENDING"
      ]);
      appendLog_(ss, "dopost_quarantine", parsed.model, "QUARANTINED", parsed.confidence, qid + " from " + (payload.source || "Email"));
      SpreadsheetApp.flush();
      return jsonOut_({ ok: true, id: qid, parsed: parsed.booking });
    }

    return jsonOut_({ ok: false, error: "unknown_type" });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}
