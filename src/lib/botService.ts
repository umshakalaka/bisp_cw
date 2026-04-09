
import type {
  PageVisitData,
  LoginEventData,
  QuizResultData,
} from "./analytics";
import {
  formatBotMessage,
  formatLoginEventMessage,
  formatQuizResultMessage,
} from "./analytics";

export type BotType = "telegram" | "discord" | "slack" | "webhook";

export interface BotConfig {
  type: BotType;
  token?: string;
  chatId?: string;
  webhookUrl?: string;
}

const sendToTelegram = async (message: string, config: BotConfig) => {
  if (!config.token || !config.chatId) {
    throw new Error("Telegram requires token and chatId");
  }

  const url = `https://api.telegram.org/bot${config.token}/sendMessage`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      chat_id: config.chatId,
      text: message,
      parse_mode: "Markdown",
    }),
  });

  if (!response.ok) {
    throw new Error(`Telegram API error: ${response.statusText}`);
  }

  return response.json();
};

const sendToDiscord = async (message: string, config: BotConfig) => {
  if (!config.webhookUrl) {
    throw new Error("Discord requires webhookUrl");
  }

  const discordMessage = message
    .replace(/\*/g, "**")
    .replace(/`([^`]+)`/g, "`$1`"); // Code

  const response = await fetch(config.webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      content: discordMessage,
      username: "Analytics Bot",
    }),
  });

  if (!response.ok) {
    throw new Error(`Discord webhook error: ${response.statusText}`);
  }

  return { success: true };
};

/**
 * Send notification to Slack webhook
 */
const sendToSlack = async (message: string, config: BotConfig) => {
  if (!config.webhookUrl) {
    throw new Error("Slack requires webhookUrl");
  }

  const response = await fetch(config.webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: message,
      mrkdwn: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`Slack webhook error: ${response.statusText}`);
  }

  return { success: true };
};

/**
 * Send notification to custom webhook
 */
const sendToWebhook = async (data: PageVisitData, config: BotConfig) => {
  if (!config.webhookUrl) {
    throw new Error("Webhook requires webhookUrl");
  }

  const response = await fetch(config.webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      event: "page_visit",
      data,
      timestamp: new Date().toISOString(),
    }),
  });

  if (!response.ok) {
    throw new Error(`Webhook error: ${response.statusText}`);
  }

  return { success: true };
};

/**
 * Send analytics data to bot
 */
export const sendToBotNotification = async (
  data: PageVisitData,
  config: BotConfig
) => {
  try {
    const message = formatBotMessage(data);

    switch (config.type) {
      case "telegram":
        return await sendToTelegram(message, config);

      case "discord":
        return await sendToDiscord(message, config);

      case "slack":
        return await sendToSlack(message, config);

      case "webhook":
        return await sendToWebhook(data, config);

      default:
        throw new Error(`Unsupported bot type: ${config.type}`);
    }
  } catch (error) {
    console.error("Bot notification error:", error);
    throw error;
  }
};

/**
 * Send login event to bot
 */
export const sendLoginEventToBot = async (
  data: LoginEventData,
  config: BotConfig
) => {
  try {
    const message = formatLoginEventMessage(data);

    switch (config.type) {
      case "telegram":
        return await sendToTelegram(message, config);

      case "discord":
        return await sendToDiscord(message, config);

      case "slack":
        return await sendToSlack(message, config);

      default:
        throw new Error(`Unsupported bot type: ${config.type}`);
    }
  } catch (error) {
    console.error("Bot notification error:", error);
    throw error;
  }
};

/**
 * Send quiz result to bot
 */
export const sendQuizResultToBot = async (
  data: QuizResultData,
  config: BotConfig
) => {
  try {
    const message = formatQuizResultMessage(data);

    switch (config.type) {
      case "telegram":
        return await sendToTelegram(message, config);

      case "discord":
        return await sendToDiscord(message, config);

      case "slack":
        return await sendToSlack(message, config);

      default:
        throw new Error(`Unsupported bot type: ${config.type}`);
    }
  } catch (error) {
    console.error("Bot notification error:", error);
    throw error;
  }
};

/**
 * Get bot configuration from environment variables
 */
export const getBotConfig = (): BotConfig | null => {
  const botType = process.env.ANALYTICS_BOT_TYPE as BotType | undefined;

  if (!botType) {
    return null;
  }

  const config: BotConfig = {
    type: botType,
  };

  switch (botType) {
    case "telegram":
      config.token = process.env.ANALYTICS_BOT_TOKEN;
      config.chatId = process.env.ANALYTICS_BOT_CHAT_ID;
      break;

    case "discord":
    case "slack":
    case "webhook":
      config.webhookUrl = process.env.BOT_WEBHOOK_URL;
      break;
  }

  return config;
};
