
import fetch from "node-fetch";

const rateLimitMap = new Map();
const MAX_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW = 60 * 60 * 1000;

function getRateLimitKey(ip) {
  return `ratelimit_${ip}`;
}

function checkRateLimit(ip) {
  const key = getRateLimitKey(ip);
  const now = Date.now();

  if (!rateLimitMap.has(key)) {
    rateLimitMap.set(key, { attempts: 1, firstAttempt: now, lastAttempt: now });
    return { allowed: true, remaining: MAX_ATTEMPTS - 1 };
  }

  const data = rateLimitMap.get(key);

  if (now - data.firstAttempt > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(key, { attempts: 1, firstAttempt: now, lastAttempt: now });
    return { allowed: true, remaining: MAX_ATTEMPTS - 1 };
  }

  if (data.attempts >= MAX_ATTEMPTS) {
    const timeLeft = Math.ceil(
      (RATE_LIMIT_WINDOW - (now - data.firstAttempt)) / 60000
    );
    return { allowed: false, remaining: 0, timeLeft };
  }

  data.attempts++;
  data.lastAttempt = now;
  rateLimitMap.set(key, data);

  return { allowed: true, remaining: MAX_ATTEMPTS - data.attempts };
}

async function logFailedAttempt(ip, code, reason) {
  const timestamp = new Date().toISOString();
  console.warn(
    `[SECURITY] Failed login attempt - IP: ${ip}, Code: ${code}, Reason: ${reason}, Time: ${timestamp}`
  );
}

async function updateCodeStorage(gistId, githubToken, codeStorage) {
  const updateResponse = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: "PATCH",
    headers: {
      Authorization: `token ${githubToken}`,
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
  return updateResponse.ok;
}

exports.handler = async (event) => {

  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {

    const ip =
      event.headers["x-forwarded-for"] ||
      event.headers["client-ip"] ||
      "unknown";

    const { code, deviceId } = JSON.parse(event.body);

    if (!code || code.length !== 6) {

      const rateLimit = checkRateLimit(ip);
      if (!rateLimit.allowed) {
        await logFailedAttempt(
          ip,
          "N/A",
          `Rate limit exceeded - ${rateLimit.timeLeft} min remaining`
        );
        return {
          statusCode: 429,
          headers,
          body: JSON.stringify({
            valid: false,
            message: `Trop de tentatives. Réessayez dans ${rateLimit.timeLeft} minute(s).`,
            rateLimitExceeded: true,
          }),
        };
      }
      await logFailedAttempt(ip, code || "empty", "Invalid code format");
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: false,
          message: "Code invalide (6 chiffres requis)",
          remaining: rateLimit.remaining,
        }),
      };
    }

    if (!deviceId) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: false,
          message:
            "Identifiant d'appareil requis. Veuillez actualiser la page.",
        }),
      };
    }

    const GIST_ID = process.env.GIST_ID;
    const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

    if (!GIST_ID || !GITHUB_TOKEN) {
      console.error("Missing GIST_ID or GITHUB_TOKEN environment variables");
      console.error("GIST_ID:", GIST_ID ? "Set" : "Missing");
      console.error("GITHUB_TOKEN:", GITHUB_TOKEN ? "Set" : "Missing");
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: false,
          message: "Configuration error - check Netlify environment variables",
        }),
      };
    }

    const response = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      headers: {
        Authorization: `token ${GITHUB_TOKEN}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (!response.ok) {
      console.error("Failed to fetch from GitHub:", response.status);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: false,
          message: "Unable to verify code - check GIST_ID",
        }),
      };
    }

    const gist = await response.json();

    if (!gist.files || !gist.files["code_storage.json"]) {
      console.error("code_storage.json not found in gist");
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: false,
          message: "Aucun code n'a été généré. Contactez l'administrateur.",
        }),
      };
    }

    const codeStorage = JSON.parse(gist.files["code_storage.json"].content);

    if (codeStorage.currentCode && !codeStorage.codes) {
      if (code !== codeStorage.currentCode) {
        const rateLimit = checkRateLimit(ip);
        if (!rateLimit.allowed) {
          await logFailedAttempt(ip, code, "Rate limit exceeded");
          return {
            statusCode: 429,
            headers,
            body: JSON.stringify({
              valid: false,
              message: `Trop de tentatives. Réessayez dans ${rateLimit.timeLeft} minute(s).`,
              rateLimitExceeded: true,
            }),
          };
        }
        await logFailedAttempt(ip, code, "Incorrect code");
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            valid: false,
            message: "Code incorrect",
            remaining: rateLimit.remaining,
          }),
        };
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: true,
          authenticated: true,
          expiresAt: codeStorage.expiresAt,
          message: "Accès autorisé",
        }),
      };
    }

    const codesData = codeStorage;

    if (!codesData.codes || !codesData.codes[code]) {
      const rateLimit = checkRateLimit(ip);
      if (!rateLimit.allowed) {
        await logFailedAttempt(ip, code, "Rate limit exceeded");
        return {
          statusCode: 429,
          headers,
          body: JSON.stringify({
            valid: false,
            message: `Trop de tentatives. Réessayez dans ${rateLimit.timeLeft} minute(s).`,
            rateLimitExceeded: true,
          }),
        };
      }
      await logFailedAttempt(ip, code, "Code not found");
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: false,
          message: "Code incorrect",
          remaining: rateLimit.remaining,
        }),
      };
    }

    const codeData = codesData.codes[code];

    if (
      codeData.expiresAt &&
      Date.now() > new Date(codeData.expiresAt).getTime()
    ) {
      const rateLimit = checkRateLimit(ip);
      await logFailedAttempt(ip, code, "Expired code");
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: false,
          message: "Code expiré - demandez un nouveau code",
          remaining: rateLimit.remaining,
        }),
      };
    }

    const MAX_DEVICES = 2;

    if (!codeData.deviceIds) {
      codeData.deviceIds = codeData.deviceId ? [codeData.deviceId] : [];
    }

    if (codeData.deviceIds.includes(deviceId)) {

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: true,
          authenticated: true,
          expiresAt: codeData.expiresAt,
          message: "Accès autorisé",
        }),
      };
    }

    if (codeData.deviceIds.length < MAX_DEVICES) {

      codeData.deviceIds.push(deviceId);
      codeData.deviceId = deviceId;
      codesData.codes[code] = codeData;
      codesData.lastUpdated = new Date().toISOString();

      const updated = await updateCodeStorage(GIST_ID, GITHUB_TOKEN, codesData);
      if (!updated) {
        console.error("Failed to update device binding");
      }

      console.log(
        `[SECURITY] Code ${code} bound to device ${deviceId} (${codeData.deviceIds.length}/${MAX_DEVICES})`
      );

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          valid: true,
          authenticated: true,
          expiresAt: codeData.expiresAt,
          message: `Accès autorisé - appareil ${codeData.deviceIds.length}/${MAX_DEVICES} enregistré`,
          deviceBound: true,
        }),
      };
    }

    await logFailedAttempt(ip, code, `Max devices reached (${MAX_DEVICES})`);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        valid: false,
        message: `⚠️ Ce code est déjà utilisé sur ${MAX_DEVICES} appareils. Limite atteinte.`,
        deviceMismatch: true,
        alertTitle: "Limite d'appareils atteinte",
        alertMessage: `Ce code d'accès est déjà enregistré sur ${MAX_DEVICES} appareils.\n\nChaque code peut être utilisé sur maximum ${MAX_DEVICES} appareils.\n\nSi vous avez besoin d'un nouveau code, veuillez en acheter un.`,
      }),
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        valid: true,
        authenticated: true,
        expiresAt: codeData.expiresAt,
        message: "Accès autorisé",
      }),
    };
  } catch (error) {
    console.error("Validation error:", error);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        valid: false,
        message: "Erreur serveur: " + error.message,
      }),
    };
  }
};
