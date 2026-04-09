import type { NextApiRequest, NextApiResponse } from "next";
import { sendToBotNotification, getBotConfig } from "@/lib/botService";
import type { PageVisitData } from "@/lib/analytics";

const getClientIp = (req: NextApiRequest): string => {

  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {

    const ip =
      typeof forwarded === "string" ? forwarded.split(",")[0] : forwarded[0];
    return ip.trim();
  }

  const realIp = req.headers["x-real-ip"];
  if (realIp) {
    return typeof realIp === "string" ? realIp : realIp[0];
  }

  const cfConnectingIp = req.headers["cf-connecting-ip"];
  if (cfConnectingIp) {
    return typeof cfConnectingIp === "string"
      ? cfConnectingIp
      : cfConnectingIp[0];
  }

  return req.socket.remoteAddress || "unknown";
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const data: PageVisitData = req.body;

    data.ipAddress = getClientIp(req);

    if (!data.route || !data.timestamp || !data.deviceInfo) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const botConfig = getBotConfig();

    if (!botConfig) {
      return res.status(200).json({ success: true, botNotified: false });
    }

    try {
      await sendToBotNotification(data, botConfig);

      return res.status(200).json({ success: true, botNotified: true });
    } catch (botError) {
      console.error("Bot notification failed:", botError);

      return res.status(200).json({
        success: true,
        botNotified: false,
        botError:
          botError instanceof Error ? botError.message : "Unknown error",
      });
    }
  } catch (error) {
    console.error("Analytics API error:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
