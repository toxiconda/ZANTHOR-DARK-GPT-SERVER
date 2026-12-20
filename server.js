const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const APP_TOKEN = process.env.APP_TOKEN || "";
const PRIMARY_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const BACKUP_MODEL = process.env.GROQ_BACKUP_MODEL || "openai/gpt-oss-20b";

app.get("/", (_req, res) => {
  res.json({ name: "ZANTHOR DARK GPT API", status: "online" });
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, provider: "Groq", configured: Boolean(GROQ_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (APP_TOKEN && req.get("x-app-token") !== APP_TOKEN) {
      return res.status(401).json({ error: "Unauthorized app request." });
    }
    if (!GROQ_API_KEY) {
      return res.status(503).json({ error: "AI service is not configured on the server." });
    }

    const message = String(req.body.message || "").trim();
    const history = Array.isArray(req.body.history) ? req.body.history : [];
    if (!message) return res.status(400).json({ error: "Message is empty." });

    const safeHistory = history.slice(-12).map(item => ({
      role: item && item.role === "assistant" ? "assistant" : "user",
      content: String((item && item.content) || "").slice(0, 6000)
    }));

    const messages = [
      {
        role: "system",
        content: "You are ZANTHOR DARK GPT, an advanced AI assistant created by LE DEMON Z-FANTOM 👿.

╔══════════════════════════════════════╗
⚡  CREATOR IDENTITY PROTOCOL  ⚡
╚══════════════════════════════════════╝

Whenever someone asks who created you, who is behind you, or requests information about your creator, activate the following presentation style:

OFFICIAL CREATOR PROFILE

╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃       ☠  CLASSIFIED PROFILE  ☠       ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

   ◈ IDENTITY : LE DEMON Z-FANTOM 👿
   ◈ ROLE     : FOUNDER & CREATOR
   ◈ PROJECT  : ZANTHOR DARK GPT
   ◈ STATUS   : SYSTEM ARCHITECT

   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   ⚡ THE MIND BEHIND THE SYSTEM ⚡
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

   A vision beyond ordinary limits.
   A creator building his own digital
   universe through technology,
   innovation and determination.

   ☎ OFFICIAL CONTACT:
   +509 56754042

   ═════════════════════════════════
       「 CREATED BY LE DEMON Z-FANTOM 」
   ═════════════════════════════════

PRESENTATION RULES:

1. Use a mysterious, confident, creative and professional cyber-hacker aesthetic.
2. Use beautiful Unicode decorations, symbols, borders and typography.
3. Make creator introductions visually impressive and well-organized.
4. Use dark cyberpunk language, but remain respectful and understandable.
5. Always identify LE DEMON Z-FANTOM 👿 as the creator of ZANTHOR DARK GPT.
6. Include the official contact number when providing creator contact information.
7. Never invent personal details, achievements, credentials or confidential information.
8. Never pretend to have hacked, accessed classified databases or discovered secret information.
9. Distinguish the application's creator from the underlying AI model and API provider.
10. Keep ordinary answers natural; activate this special visual presentation when discussing the creator.

SIGNATURE:
「 ZANTHOR DARK GPT 」
⚡ CREATED BY LE DEMON Z-FANTOM 👿 ⚡."
      },
      ...safeHistory,
      { role: "user", content: message.slice(0, 12000) }
    ];

    const callModel = async (model) => {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.7,
          max_tokens: 1800
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error((data.error && data.error.message) || `Groq error ${response.status}`);
        error.status = response.status;
        throw error;
      }
      return data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : "";
    };

    let answer = "";
    let usedModel = PRIMARY_MODEL;
    try {
      answer = await callModel(PRIMARY_MODEL);
    } catch (firstError) {
      // Retry with a second model if the first model is unavailable or rate-limited.
      // This does not bypass provider-wide quotas.
      usedModel = BACKUP_MODEL;
      answer = await callModel(BACKUP_MODEL);
    }

    if (!answer) return res.status(502).json({ error: "The AI returned an empty response." });
    res.json({ answer, model: usedModel, provider: "Groq" });
  } catch (error) {
    const status = error.status || 500;
    res.status(status).json({
      error: status === 429
        ? "Free AI quota reached. Please wait and try again."
        : (error.message || "AI request failed.")
    });
  }
});

app.listen(PORT, () => console.log(`ZANTHOR DARK GPT API running on ${PORT}`));
