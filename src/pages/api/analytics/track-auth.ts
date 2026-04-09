import type { NextApiRequest, NextApiResponse } from "next";
import { sendLoginEventToBot, getBotConfig } from "@/lib/botService";
import type { LoginEventData } from "@/lib/analytics";

/**
 * Extract IP address from request headers
 */
const getClientIp = (req: NextApiRequest): string => {
  // Check various headers for IP (in order of reliability)
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    // x-forwarded-for can contain multiple IPs, get the first one
    const ip =
      typeof forwarded === "string" ? forwarded.split(",")[0] : forwarded[0];
    return ip.trim();
  }

  const realIp = req.headers["x-real-ip"];
  if (realIp) {
    return typeof realIp === "string" ? realIp : realIp[0];
  }

  const cfConnectingIp = req.headers["cf-connecting-ip"]; // Cloudflare
  if (cfConnectingIp) {
    return typeof cfConnectingIp === "string"
      ? cfConnectingIp
      : cfConnectingIp[0];
  }

  // Fallback to socket address
  return req.socket.remoteAddress || "unknown";
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const data: LoginEventData = req.body;

    // Add IP address from request
    data.ipAddress = getClientIp(req);

    // Validate required fields
    if (!data.eventType || !data.timestamp || !data.deviceInfo) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Get bot configuration
    const botConfig = getBotConfig();

    if (!botConfig) {
      // If no bot is configured, just log and return success

      return res.status(200).json({ success: true, botNotified: false });
    }

    // Send notification to bot
    try {
      await sendLoginEventToBot(data, botConfig);

      return res.status(200).json({ success: true, botNotified: true });
    } catch (botError) {
      console.error("Bot notification failed:", botError);
      // Still return success for tracking, even if bot fails
      return res.status(200).json({
        success: true,
        botNotified: false,
        botError:
          botError instanceof Error ? botError.message : "Unknown error",
      });
    }
  } catch (error) {
    console.error("Auth tracking API error:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
