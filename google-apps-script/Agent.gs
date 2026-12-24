/**
 * TableDesk AI — Autonomous Agent & Gemini Wrapper (Agent.gs)
 * Uses free-tier `gemini-3.5-flash-lite` (when GEMINI_API_KEY Script Property is set)
 * with strict PII scrubbing and deterministic zero-API fallback.
 */

function callGeminiLite_(promptText, cfg) {
  const apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
  const model = (cfg && cfg.GeminiModel) ? String(cfg.GeminiModel).trim() : "gemini-3.5-flash-lite";
  if (!apiKey) return null;

  const scrubbed = scrubPii_(promptText).slice(0, 1800);
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
  try {
    const resp = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      muteHttpExceptions: true,
      headers: { "x-goog-api-key": apiKey },
      payload: JSON.stringify({
        contents: [{ parts: [{ text: scrubbed }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 320 }
      })
    });
    if (resp.getResponseCode() !== 200) return null;
    const json = JSON.parse(resp.getContentText());
    const text = json && json.candidates && json.candidates[0] &&
      json.candidates[0].content && json.candidates[0].content.parts &&
      json.candidates[0].content.parts[0] && json.candidates[0].content.parts[0].text;
    return text ? { text: String(text).trim(), model: model } : null;
  } catch (e) {
    return null;
  }
}

/**
 * Parses broken Chope / Oddle / Quandoo / TableCheck / SevenRooms emails.
 * Scrubs SG phone, email, and NRIC before any Gemini call; always falls back cleanly.
 */
function parseReservationTextWithFallback_(rawText, cfg) {
  const safeText = String(rawText || "");
  const paxM = safeText.match(/(\d{1,2})\s*(?:pax|guests?|people|covers?)/i);
  const timeM = safeText.match(/(\d{1,2}:\d{2}\s*(?:am|pm)?)/i);
  const phoneM = safeText.match(/(\+65[\s\-]?\d{4}[\s\-]?\d{4}|\b[3689]\d{3}[\s\-]?\d{4}\b)/);
  const nameM = safeText.match(/(?:guest\s*name|name|diner|customer)\s*[:\-]\s*([A-Za-z .'-]{2,40})/i);

  const tags = [];
  if (/\bvip\b/i.test(safeText)) tags.push("VIP");
  if (/allerg|nut|shellfish|gluten|halal/i.test(safeText)) tags.push("Allergy");
  if (/birthday|cake|anniversary/i.test(safeText)) tags.push("Occasion");

  const fallbackBooking = {
    guest: nameM ? nameM[1].trim() : "Channel Guest",
    phone: phoneM ? normalizeSgPhone_(phoneM[1]) : "",
    pax: paxM ? Math.min(Math.max(parseInt(paxM[1], 10), 1), 20) : 2,
    time: timeM ? timeM[1].trim() : "19:30",
    tags: tags,
    notes: scrubPii_(safeText).slice(0, 180)
  };

  // Optional free-tier Gemini enrichment using PII-scrubbed text only
  const ai = callGeminiLite_(
    "Extract JSON ONLY with keys {guest,pax,time,tags,notes} from this restaurant email (placeholders like [REDACTED_PHONE] must stay redacted):\n" +
    scrubPii_(safeText),
    cfg
  );
  if (ai && ai.text) {
    try {
      const m = ai.text.match(/\{[\s\S]*\}/);
      if (m) {
        const parsed = JSON.parse(m[0]);
        return {
          model: ai.model,
          confidence: 0.92,
          booking: {
            guest: parsed.guest ? String(parsed.guest).slice(0, 80) : fallbackBooking.guest,
            phone: fallbackBooking.phone, // Kept locally, never sent to Gemini
            pax: parsed.pax ? Math.min(Math.max(parseInt(parsed.pax, 10), 1), 20) : fallbackBooking.pax,
            time: parsed.time ? String(parsed.time).slice(0, 12) : fallbackBooking.time,
            tags: Array.isArray(parsed.tags) ? parsed.tags : fallbackBooking.tags,
            notes: scrubPii_(parsed.notes || fallbackBooking.notes).slice(0, 180)
          }
        };
      }
    } catch (e) {
      // Fall through to zero-API fallback
    }
  }

  return {
    model: "zero-api-fallback",
    confidence: nameM && paxM ? 0.85 : 0.65,
    booking: fallbackBooking
  };
}

/**
 * Tier-2 PDPA-scrubbed chat handler for `doPost({ type: "chat" })`.
 */
function handleAgentChat_(scrubbedMessage, mode, cfg) {
  const venue = (cfg && cfg.RestaurantName) || "Veranda 42 Bistro & Bar";
  const hours = (cfg && cfg.OperatingHours) || "Tue–Sun 11:30–14:30 & 17:30–22:30 (Closed Mon)";
  const address = (cfg && cfg.Address) || "42 Joo Chiat Place, Singapore 427766";

  const systemContext = {
    sales: "You are TableDesk AI Sales Assistant for Singapore F&B owners. Pricing: S$79/outlet/mo, 14-day free trial, S$0 setup, 0% commission on direct bookings, Quandoo 31 Dec 2026 closure migration included, offline-first, PDPA/DNC safe.",
    diner: "You are the friendly diner concierge for " + venue + " (" + address + "). Hours: " + hours + ". Never request NRIC/FIN or payment details.",
    host: "You are the concise Host Copilot for " + venue + ". Answer briefly in 1-2 sentences.",
    manager: "You are the Manager Ops assistant for " + venue + ". Summarize concisely."
  };

  const ai = callGeminiLite_((systemContext[mode] || systemContext.sales) + "\nUser: " + scrubbedMessage, cfg);
  if (ai && ai.text) {
    return { reply: ai.text, model: ai.model, confidence: 0.90 };
  }

  // Deterministic zero-API fallback
  const fallback = {
    sales: "TableDesk AI is S$79/outlet/mo (14-day free trial, S$0 setup, 0% direct booking commission). Includes Quandoo 31 Dec 2026 migration, Chope/Oddle email sync, offline floor plan, and PDPA/DNC-safe WhatsApp recovery.",
    diner: "We're open " + hours + " at " + address + ". Share your party size and preferred time to reserve directly with $0 fee!",
    host: "Use Host Copilot commands like 'Which table fits 6?', 'Seat Kenneth at T8', 'Bump T2 +15m', or 'Log missed call 98765432'.",
    manager: "Check the Agent Feed tab for pending human-in-the-loop drafts or trigger the 45-day win-back scan and 9 PM SGT briefing."
  };
  return { reply: fallback[mode] || fallback.sales, model: "zero-api-fallback", confidence: 0.80 };
}

function queueBookingConfirmationOutbox_(ss, cfg, info) {
  const venue = cfg.RestaurantName || "Veranda 42 Bistro & Bar";
  const oid = "AI-BK-" + String(info.code || Date.now()).slice(-4);
  const draft = info.needsManager
    ? "Hi " + info.guest + ", thanks for requesting a table for " + info.pax + " at " + venue + " at " + info.time + " (Ref " + info.code + "). Our manager will confirm shortly!"
    : "Hi " + info.guest + ", your table for " + info.pax + " at " + venue + " at " + info.time + " is confirmed (Ref " + info.code + ")!";
  ss.getSheetByName(SHEET_TABS.AGENT_OUTBOX).appendRow([
    oid,
    sgtTimestamp_(),
    info.needsManager ? "Loop 1 · Manager Escalation" : "Loop 1 · Booking Confirmation",
    "booking",
    scrubPii_(info.guest),
    info.phone,
    0.99,
    info.optIn ? "Opt-In Verified" : "Transactional DNC-Safe",
    "PENDING",
    draft,
    info.pax + " pax @ " + info.time + " · Direct ($0 commission)"
  ]);
  return oid;
}
