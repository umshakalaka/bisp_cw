

import fetch from "node-fetch";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_KEY = process.env.ADMIN_KEY;
const GIST_ID = process.env.GIST_ID;
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const SITE_URL =
  process.env.URL || process.env.SITE_URL || "https://your-site.netlify.app";

const pendingRequests = new Map();

async function sendMessage(chatId, text, options = {}) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;

  const body = {
    chat_id: chatId,
    text,
    parse_mode: "Markdown",
    ...options,
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  return response.json();
}

async function answerCallbackQuery(callbackQueryId, text = "") {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/answerCallbackQuery`;

  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      callback_query_id: callbackQueryId,
      text,
    }),
  });
}

async function getCodeStorage() {
  const response = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    headers: {
      Authorization: `token ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github.v3+json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch code storage");
  }

  const gist = await response.json();
  const content = gist.files["code_storage.json"]?.content;

  if (!content) {
    return {
      codes: {},
      adminCodes: {},
      authorizedAdmins: {},
      lastUpdated: new Date().toISOString(),
    };
  }

  const data = JSON.parse(content);

  if (!data.adminCodes) data.adminCodes = {};
  if (!data.authorizedAdmins) data.authorizedAdmins = {};
  if (!data.codes) data.codes = {};

  return data;
}

async function updateCodeStorage(codeStorage) {
  const response = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    method: "PATCH",
    headers: {
      Authorization: `token ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github.v3+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      files: {
        "code_storage.json": {
          content: JSON.stringify(codeStorage, null, 2),
        },
      },
    }),
  });

  return response.ok;
}

async function isAuthorizedAdmin(chatId) {
  try {
    const storage = await getCodeStorage();
    const admin = storage.authorizedAdmins[String(chatId)];

    if (!admin) return false;

    return true;
  } catch {
    return false;
  }
}

async function validateAdminCode(code, chatId, username) {
  try {
    const storage = await getCodeStorage();

    if (!storage.adminCodes || !storage.adminCodes[code]) {
      return { valid: false, message: "Code invalide" };
    }

    storage.authorizedAdmins[String(chatId)] = {
      chatId: String(chatId),
      username: username || "",
      authorizedAt: new Date().toISOString(),
    };

    storage.lastUpdated = new Date().toISOString();
    await updateCodeStorage(storage);

    return { valid: true, message: "Accès accordé!" };
  } catch (error) {
    console.error("Admin code validation error:", error);
    return { valid: false, message: "Erreur de validation" };
  }
}

function generateAdminCode() {

  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

async function generateCodeForUser(telegramUserId, telegramUsername) {
  const response = await fetch(`${SITE_URL}/.netlify/functions/generate-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      adminKey: ADMIN_KEY,
      validityDays: 30,
      telegramUserId,
      telegramUsername,
    }),
  });

  return response.json();
}

function getMainMenu() {
  return {
    reply_markup: {
      inline_keyboard: [
        [{ text: "🔑 Générer un nouveau code", callback_data: "generate" }],
        [{ text: "📊 Voir les codes actifs", callback_data: "list_codes" }],
      ],
    },
  };
}

async function handleWelcome(chatId) {
  await sendMessage(
    chatId,
    "🇨🇦 *Bienvenue sur TCF Canada Bot!*\n\n" +
      "Ce bot vous permet de gérer les codes d'accès pour l'application TCF Canada.\n\n" +
      "📚 *Fonctionnalités:*\n" +
      "• Générer des codes d'accès utilisateur\n" +
      "• Voir les codes actifs\n" +
      "• Chaque code fonctionne sur 2 appareils maximum\n\n" +
      "🔐 _Accès réservé aux administrateurs autorisés_",
    {
      reply_markup: {
        inline_keyboard: [
          [{ text: "🚀 Démarrer", callback_data: "start_bot" }],
        ],
      },
    }
  );
}

async function handleStart(chatId) {

  const isAdmin = await isAuthorizedAdmin(chatId);

  if (!isAdmin) {

    pendingRequests.set(chatId, { action: "waiting_admin_code" });

    await sendMessage(
      chatId,
      "🔐 *Accès Admin - TCF Canada*\n\n" +
        "Pour accéder au panneau d'administration, veuillez entrer votre code d'accès admin.\n\n" +
        "📝 _Entrez votre code à 8 caractères:_",
      {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "❓ Comment obtenir un code?",
                callback_data: "help_get_code",
              },
            ],
          ],
        },
      }
    );
    return;
  }

  await sendMessage(
    chatId,
    "🔐 *Panel Admin - TCF Canada*\n\n" +
      "Bienvenue dans le panneau d'administration.\n" +
      "Utilisez les boutons ci-dessous pour gérer les codes d'accès.\n\n" +
      "⚠️ Chaque code utilisateur peut être utilisé sur 2 appareils maximum.",
    getMainMenu()
  );
}

async function handleAdminCodeInput(chatId, code, username) {
  const result = await validateAdminCode(
    code.trim().toUpperCase(),
    chatId,
    username
  );

  if (result.valid) {
    await sendMessage(
      chatId,
      "✅ *Authentification réussie!*\n\n" +
        "Votre code admin a été validé et supprimé (usage unique).\n" +
        "Vous avez maintenant accès au panneau d'administration.",
      getMainMenu()
    );
  } else {
    await sendMessage(
      chatId,
      `❌ *Échec de l'authentification*\n\n${result.message}\n\n` +
        "Veuillez réessayer ou contacter le super-admin.",
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: "🔄 Réessayer", callback_data: "retry_auth" }],
          ],
        },
      }
    );
  }

  return null;
}

async function handleCreateAdminCode(chatId) {
  try {
    const storage = await getCodeStorage();

    const code = generateAdminCode();

    if (!storage.adminCodes) storage.adminCodes = {};

    storage.adminCodes[code] = {
      code,
      createdAt: new Date().toISOString(),
      createdBy: String(chatId),
    };

    storage.lastUpdated = new Date().toISOString();
    await updateCodeStorage(storage);

    await sendMessage(
      chatId,
      "🎫 *Nouveau code admin créé!*\n\n" +
        `📌 Code: \`${code}\`\n\n` +
        "⚠️ Ce code est à *usage unique*.\n" +
        "Partagez-le avec le nouvel admin.\n" +
        "Il sera supprimé après utilisation.",
      getMainMenu()
    );
  } catch (error) {
    console.error("Create admin code error:", error);
    await sendMessage(
      chatId,
      "❌ *Erreur*\n\n" + "Impossible de créer le code admin.",
      getMainMenu()
    );
  }
}

async function handleGenerateCode(chatId) {
  await sendMessage(chatId, "⏳ *Génération du code en cours...*");

  try {
    const result = await generateCodeForUser(null, null);

    if (result.success) {
      await sendMessage(
        chatId,
        "✅ *Nouveau code généré!*\n\n" +
          `📌 Code: \`${result.code}\`\n` +
          `⏱ Validité: 30 jours\n` +
          `📅 Expire le: ${new Date(result.expiresAt).toLocaleDateString(
            "fr-FR"
          )}\n\n` +
          "_Partagez ce code avec votre utilisateur._\n" +
          "⚠️ Ce code peut être utilisé sur 2 appareils maximum.",
        getMainMenu()
      );
    } else {
      await sendMessage(
        chatId,
        "❌ *Erreur*\n\n" + (result.error || "Impossible de générer le code."),
        getMainMenu()
      );
    }
  } catch (error) {
    await sendMessage(chatId, "❌ *Erreur*\n\n" + error.message, getMainMenu());
  }
}

async function handleListCodes(chatId) {
  const GIST_ID = process.env.GIST_ID;
  const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

  try {
    const response = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      headers: {
        Authorization: `token ${GITHUB_TOKEN}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch codes");
    }

    const gist = await response.json();
    const codeStorage = JSON.parse(gist.files["code_storage.json"].content);

    if (!codeStorage.codes || Object.keys(codeStorage.codes).length === 0) {
      await sendMessage(
        chatId,
        "📊 *Codes actifs*\n\n" + "_Aucun code actif pour le moment._",
        getMainMenu()
      );
      return;
    }

    let message = "📊 *Codes actifs*\n\n";
    const now = Date.now();

    for (const [code, data] of Object.entries(codeStorage.codes)) {
      const expiresAt = new Date(data.expiresAt);
      const isExpired = expiresAt.getTime() < now;

      const deviceIds =
        data.deviceIds || (data.deviceId ? [data.deviceId] : []);
      const deviceCount = deviceIds.length;
      const isBound = deviceCount > 0;

      if (!isExpired) {
        message += `${isBound ? "🔒" : "🔓"} \`${code}\`\n`;
        message += `   └ Appareils: ${deviceCount}/2\n`;

        if (deviceCount > 0) {
          deviceIds.forEach((devId, index) => {

            const shortId = devId.substring(0, 12) + "...";
            message += `   └ 📱 Appareil ${index + 1}: \`${shortId}\`\n`;
          });
        }

        message += `   └ Expire: ${expiresAt.toLocaleDateString("fr-FR")}\n`;
        if (data.telegramUserId) {
          message += `   └ User: ${data.telegramUserId}\n`;
        }
        message += "\n";
      }
    }

    await sendMessage(chatId, message, getMainMenu());
  } catch {
    await sendMessage(
      chatId,
      "❌ *Erreur*\n\n" + "Impossible de récupérer les codes.",
      getMainMenu()
    );
  }
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method not allowed" };
  }

  try {
    const update = JSON.parse(event.body);

    if (update.callback_query) {
      const callbackQuery = update.callback_query;
      const chatId = callbackQuery.message.chat.id;
      const data = callbackQuery.data;

      await answerCallbackQuery(callbackQuery.id);

      if (data === "help_get_code") {
        await sendMessage(
          chatId,
          "❓ *Comment obtenir un code admin?*\n\n" +
            "1. Contactez un administrateur existant\n" +
            "2. Demandez-lui de créer un code admin pour vous\n" +
            "3. Entrez le code reçu ici\n\n" +
            "_Le code est à usage unique et sera supprimé après utilisation._"
        );
        return { statusCode: 200, body: "OK" };
      }

      if (data === "retry_auth") {
        pendingRequests.set(chatId, { action: "waiting_admin_code" });
        await sendMessage(
          chatId,
          "🔐 *Entrez votre code admin:*\n\n" + "_Code à 8 caractères_"
        );
        return { statusCode: 200, body: "OK" };
      }

      if (data === "start_bot") {
        await handleStart(chatId);
        return { statusCode: 200, body: "OK" };
      }

      const isAdmin = await isAuthorizedAdmin(chatId);
      if (!isAdmin) {
        await sendMessage(
          chatId,
          "⛔ Accès non autorisé. Envoyez /start pour vous authentifier."
        );
        return { statusCode: 200, body: "OK" };
      }

      if (data === "back_main") {
        pendingRequests.delete(chatId);
        await sendMessage(
          chatId,
          "🔐 *Panel Admin - TCF Canada*",
          getMainMenu()
        );
      } else if (data === "generate") {
        await handleGenerateCode(chatId);
      } else if (data === "list_codes") {
        await handleListCodes(chatId);
      } else if (data === "create_admin_code") {
        await handleCreateAdminCode(chatId);
      }

      return { statusCode: 200, body: "OK" };
    }

    if (update.message) {
      const message = update.message;
      const chatId = message.chat.id;
      const text = message.text || "";
      const username = message.from?.username || "";

      if (text === "/start") {
        pendingRequests.delete(chatId);
        await handleWelcome(chatId);
        return { statusCode: 200, body: "OK" };
      }

      if (text === "/menu") {
        pendingRequests.delete(chatId);
        await handleStart(chatId);
        return { statusCode: 200, body: "OK" };
      }

      if (text === "/help") {
        await sendMessage(
          chatId,
          "ℹ️ *Aide*\n\n" +
            "/start - Démarrer / S'authentifier\n" +
            "/menu - Afficher le menu principal\n" +
            "/help - Afficher cette aide\n\n" +
            "*Pour devenir admin:*\n" +
            "1. Obtenez un code admin d'un admin existant\n" +
            "2. Envoyez /start et entrez le code\n\n" +
            "*Pour les admins:*\n" +
            "Utilisez les boutons pour générer et gérer les codes."
        );
        return { statusCode: 200, body: "OK" };
      }

      const pendingState = pendingRequests.get(chatId);

      if (pendingState) {
        if (pendingState.action === "waiting_admin_code") {
          await handleAdminCodeInput(chatId, text, username);
          pendingRequests.delete(chatId);
          return { statusCode: 200, body: "OK" };
        }

        pendingRequests.delete(chatId);
        return { statusCode: 200, body: "OK" };
      }

      const isAdmin = await isAuthorizedAdmin(chatId);
      if (isAdmin) {
        await sendMessage(
          chatId,
          "💡 Utilisez /menu pour afficher le panneau d'administration.",
          getMainMenu()
        );
      } else {
        await sendMessage(
          chatId,
          "👋 Bienvenue!\n\n" + "Envoyez /start pour vous authentifier."
        );
      }
    }

    return { statusCode: 200, body: "OK" };
  } catch (error) {
    console.error("Bot error:", error);
    return { statusCode: 200, body: "OK" };
  }
};
