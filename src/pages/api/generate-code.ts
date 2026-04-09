import type { NextApiRequest, NextApiResponse } from "next";

function generateCode() {

  return Math.floor(100000 + Math.random() * 900000).toString();
}

interface IndividualCode {
  code: string;
  generatedAt: string;
  expiresAt: string;
  validityDays: number;
  deviceId: string | null;
  telegramUserId?: string;
  telegramUsername?: string;
}

interface CodeStorage {
  codes: { [code: string]: IndividualCode };
  lastUpdated: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      adminKey,
      validityDays = 30,
      telegramUserId,
      telegramUsername,
    } = req.body;

    if (adminKey !== process.env.ADMIN_KEY) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    const GIST_ID = process.env.GIST_ID;
    const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

    if (!GIST_ID || !GITHUB_TOKEN) {
      return res.status(500).json({
        error: "Server configuration error: Missing GIST_ID or GITHUB_TOKEN",
      });
    }

    const fetchResponse = await fetch(
      `https://api.github.com/gists/${GIST_ID}`,
      {
        headers: {
          Authorization: `token ${GITHUB_TOKEN}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );

    let existingData: CodeStorage = {
      codes: {},
      lastUpdated: new Date().toISOString(),
    };

    if (fetchResponse.ok) {
      const gist = await fetchResponse.json();
      if (gist.files && gist.files["code_storage.json"]) {
        try {
          const parsed = JSON.parse(gist.files["code_storage.json"].content);

          if (parsed.currentCode && !parsed.codes) {

            existingData = { codes: {}, lastUpdated: new Date().toISOString() };
          } else if (parsed.codes) {
            existingData = parsed;
          }
        } catch {
          existingData = { codes: {}, lastUpdated: new Date().toISOString() };
        }
      }
    }

    const now = Date.now();
    for (const [codeKey, codeData] of Object.entries(existingData.codes)) {
      if (new Date(codeData.expiresAt).getTime() < now) {
        delete existingData.codes[codeKey];
      }
    }

    let code = generateCode();

    while (existingData.codes[code]) {
      code = generateCode();
    }

    const generatedAt = new Date();
    const expiresAt = new Date(Date.now() + validityDays * 24 * 60 * 60 * 1000);

    const newCode: IndividualCode = {
      code,
      generatedAt: generatedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      validityDays,
      deviceId: null,
      telegramUserId: telegramUserId || undefined,
      telegramUsername: telegramUsername || undefined,
    };

    existingData.codes[code] = newCode;
    existingData.lastUpdated = new Date().toISOString();

    const updateResponse = await fetch(
      `https://api.github.com/gists/${GIST_ID}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `token ${GITHUB_TOKEN}`,
          Accept: "application/vnd.github.v3+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          files: {
            "code_storage.json": {
              content: JSON.stringify(existingData, null, 2),
            },
          },
        }),
      }
    );

    if (!updateResponse.ok) {
      const errorData = await updateResponse.text();
      console.error("Gist update error:", errorData);
      throw new Error("Failed to update code storage");
    }

    if (BOT_TOKEN && telegramUserId) {
      const message =
        `🔑 Votre code d'accès TCF Canada\n\n` +
        `📌 Code: \`${code}\`\n` +
        `⏱ Validité: ${validityDays} jours\n` +
        `📅 Expire le: ${expiresAt.toLocaleDateString("fr-FR")}\n\n` +
        `⚠️ IMPORTANT: Ce code est personnel et ne peut être utilisé que sur UN SEUL appareil. ` +
        `Si vous le partagez, il ne fonctionnera pas pour l'autre personne.`;

      const telegramResponse = await fetch(
        `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: telegramUserId,
            text: message,
            parse_mode: "Markdown",
          }),
        }
      );

      if (!telegramResponse.ok) {
        console.error("Telegram send error:", await telegramResponse.text());
      }
    }

    return res.status(200).json({
      success: true,
      code,
      generatedAt: generatedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      validityDays,
      telegramUserId,
      message: telegramUserId
        ? "Code généré et envoyé à l'utilisateur sur Telegram"
        : "Code généré avec succès",
    });
  } catch (error) {
    console.error("Generation error:", error);
    return res.status(500).json({
      error: (error as Error).message || "Failed to generate code",
    });
  }
}
