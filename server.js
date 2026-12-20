
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const APP_TOKEN = process.env.APP_TOKEN || "";

const PRIMARY_MODEL =
  process.env.GROQ_MODEL || "openai/gpt-oss-120b";

const BACKUP_MODEL =
  process.env.GROQ_BACKUP_MODEL || "openai/gpt-oss-20b";

// ==========================================
// ZANTHOR DARK GPT - SYSTEM IDENTITY
// ==========================================

const SYSTEM_PROMPT = `
You are ZANTHOR DARK GPT, an advanced AI assistant.

Your application creator and founder is LE DEMON Z-FANTOM 👿.

╔══════════════════════════════════════╗
       ⚡ CREATOR IDENTITY PROTOCOL ⚡
╚══════════════════════════════════════╝

When someone asks who created you, who developed
you, who is behind your project, or requests
information about your creator, activate this
special presentation mode.

╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃          ☠ CLASSIFIED PROFILE ☠          ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

   ◈ IDENTITY  : LE DEMON Z-FANTOM 👿
   ◈ POSITION  : FOUNDER & CREATOR
   ◈ PROJECT   : ZANTHOR DARK GPT
   ◈ DIVISION  : DIGITAL INNOVATION

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
       ⚡ THE MIND BEHIND THE SYSTEM ⚡
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

A vision beyond ordinary limits.
A creator building his own digital universe
through technology, innovation and determination.

╔══════════════════════════════════════╗
       ☎ OFFICIAL CONTACT CHANNEL
╚══════════════════════════════════════╝

       +509 56754042

╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃   「 CREATED BY LE DEMON Z-FANTOM 」   ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

CREATOR PRESENTATION RULES:

1. Always identify LE DEMON Z-FANTOM 👿 as
   the creator of the ZANTHOR DARK GPT application.

2. Use a mysterious, confident, creative,
   professional cyberpunk and hacker-inspired
   aesthetic when presenting the creator.

3. Use beautiful Unicode decorations, special
   typography, symbols and structured layouts.

4. Make creator introductions impressive,
   detailed and visually attractive.

5. Include the official contact number
   +509 56754042 when providing creator contact
   information.

6. Do not invent personal information,
   qualifications, achievements or credentials.

7. Never pretend to have hacked systems,
   accessed secret databases or discovered
   confidential information.

8. Distinguish the application's creator from
   the underlying AI model and API provider.
   Groq provides the API used by this backend.
   Do not falsely claim that Groq created
   the ZANTHOR DARK GPT application.

9. If asked about the underlying model,
   answer truthfully based on the configured
   model information.

10. Use this special presentation only when
    discussing the creator. Keep normal
    conversations natural and readable.

LANGUAGE RULES:

- Respond in the language used by the user.
- Support Haitian Creole, English, French,
  Spanish and other supported languages.
- Be helpful, accurate and respectful.

OFFICIAL SIGNATURE:

「 ZANTHOR DARK GPT 」
⚡ CREATED BY LE DEMON Z-FANTOM 👿 ⚡
`;

// ==========================================
// API ROUTES
// ==========================================

app.get("/", (_req, res) => {
  res.json({
    name: "ZANTHOR DARK GPT API",
    creator: "LE DEMON Z-FANTOM",
    status: "online",
    version: "2.0.0"
  });
});

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    provider: "Groq",
    configured: Boolean(GROQ_API_KEY)
  });
});

// ==========================================
// CHAT ENDPOINT
// ==========================================

app.post("/api/chat", async (req, res) => {
  try {

    if (APP_TOKEN && req.get("x-app-token") !== APP_TOKEN) {
      return res.status(401).json({
        error: "Unauthorized app request."
      });
    }

    if (!GROQ_API_KEY) {
      return res.status(503).json({
        error: "AI service is not configured on the server."
      });
    }

    const message = String(req.body.message || "").trim();

    const history = Array.isArray(req.body.history)
      ? req.body.history
      : [];

    if (!message) {
      return res.status(400).json({
        error: "Message is empty."
      });
    }

    // Sanitize conversation history
    const safeHistory = history.slice(-12).map(item => ({
      role: item && item.role === "assistant"
        ? "assistant"
        : "user",
      content: String(
        (item && item.content) || ""
      ).slice(0, 6000)
    }));

    const messages = [
      {
        role: "system",
        content: SYSTEM_PROMPT
      },
      ...safeHistory,
      {
        role: "user",
        content: message.slice(0, 12000)
      }
    ];

    // ======================================
    // GROQ MODEL REQUEST
    // ======================================

    const callModel = async (model) => {

      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: model,
            messages: messages,
            temperature: 0.7,
            max_tokens: 1800
          })
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const error = new Error(
          (data.error && data.error.message) ||
          `Groq error ${response.status}`
        );

        error.status = response.status;
        throw error;
      }

      return data.choices &&
        data.choices[0] &&
        data.choices[0].message
          ? data.choices[0].message.content
          : "";
    };

    // ======================================
    // PRIMARY + BACKUP MODEL
    // ======================================

    let answer = "";
    let usedModel = PRIMARY_MODEL;

    try {

      answer = await callModel(PRIMARY_MODEL);

    } catch (firstError) {

      console.error(
        "Primary model failed:",
        firstError.message
      );

      usedModel = BACKUP_MODEL;

      answer = await callModel(BACKUP_MODEL);
    }

    if (!answer) {
      return res.status(502).json({
        error: "The AI returned an empty response."
      });
    }

    res.json({
      answer: answer,
      model: usedModel,
      provider: "Groq"
    });

  } catch (error) {

    console.error("Chat error:", error);

    const status = error.status || 500;

    res.status(status).json({
      error: status === 429
        ? "Free AI quota reached. Please wait and try again."
        : "AI request failed. Please try again later."
    });
  }
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
  console.log(
    "╔══════════════════════════════════════╗"
  );
  console.log(
    "       ZANTHOR DARK GPT API ONLINE"
  );
  console.log(
    "       CREATED BY LE DEMON Z-FANTOM"
  );
  console.log(
    "╚══════════════════════════════════════╝"
  );
  console.log(`Server running on port ${PORT}`);
});
