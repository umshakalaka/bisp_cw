export interface DeviceInfo {
  userAgent: string;
  platform: string;
  language: string;
  screenResolution: string;
  deviceType: "mobile" | "tablet" | "desktop";
  isTouchDevice: boolean;
}

export interface PageVisitData {
  route: string;
  fullUrl: string;
  timestamp: string;
  deviceInfo: DeviceInfo;
  sessionId: string;
  deviceId: string;
  referrer: string;
  ipAddress?: string;
  isAuthenticated?: boolean;
  userId?: string;
}

export type AuthEventType = "login_success" | "login_failure" | "logout";

export interface LoginEventData {
  eventType: AuthEventType;
  timestamp: string;
  deviceInfo: DeviceInfo;
  sessionId: string;
  deviceId: string;
  code?: string;
  errorMessage?: string;
  fullUrl: string;
  ipAddress?: string;
}

export interface QuizResultData {
  timestamp: string;
  deviceInfo: DeviceInfo;
  sessionId: string;
  deviceId: string;
  testType: "oral" | "ecrite";
  testNumber: number | string;
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  score: number;
  nclcScore: number;
  maxPossiblePoints: number;
  fullUrl: string;
  ipAddress?: string;
  userId?: string;
}

export const getDeviceInfo = (): DeviceInfo => {
  if (typeof window === "undefined") {
    return {
      userAgent: "server",
      platform: "server",
      language: "unknown",
      screenResolution: "unknown",
      deviceType: "desktop",
      isTouchDevice: false,
    };
  }

  const userAgent = navigator.userAgent;
  const platform = navigator.platform;
  const language = navigator.language;
  const screenResolution = `${window.screen.width}x${window.screen.height}`;

  const isMobile =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      userAgent,
    );
  const isTablet = /(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(
    userAgent,
  );

  let deviceType: "mobile" | "tablet" | "desktop" = "desktop";
  if (isTablet) {
    deviceType = "tablet";
  } else if (isMobile) {
    deviceType = "mobile";
  }

  const isTouchDevice =
    "ontouchstart" in window || navigator.maxTouchPoints > 0;

  return {
    userAgent,
    platform,
    language,
    screenResolution,
    deviceType,
    isTouchDevice,
  };
};

export const getSessionId = (): string => {
  if (typeof window === "undefined") return "server-session";

  const storageKey = "analytics_session_id";
  let sessionId = sessionStorage.getItem(storageKey);

  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random()
      .toString(36)
      .substring(2, 9)}`;
    sessionStorage.setItem(storageKey, sessionId);
  }

  return sessionId;
};

export const getDeviceId = (): string => {
  if (typeof window === "undefined") return "server-device";

  const storageKey = "analytics_device_id";
  let deviceId = localStorage.getItem(storageKey);

  if (!deviceId) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    let canvasFingerprint = "no-canvas";

    if (ctx) {
      ctx.textBaseline = "top";
      ctx.font = "14px Arial";
      ctx.fillText("fingerprint", 2, 2);
      canvasFingerprint = canvas.toDataURL().slice(-50);
    }

    const fingerprint = [
      navigator.userAgent,
      navigator.language,
      screen.colorDepth,
      screen.width + "x" + screen.height,
      new Date().getTimezoneOffset(),
      navigator.hardwareConcurrency || "unknown",
      navigator.platform,
      canvasFingerprint,
    ].join("|");

    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
      const char = fingerprint.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }

    deviceId = `device_${Math.abs(hash).toString(36)}_${Date.now().toString(
      36,
    )}`;
    localStorage.setItem(storageKey, deviceId);
  }

  return deviceId;
};

const sendToGoogleAnalytics = (
  eventName: string,
  eventParams?: Record<string, any>,
) => {
  if (
    typeof window === "undefined" ||
    typeof (window as any).gtag !== "function"
  ) {
    return;
  }

  try {
    (window as any).gtag("event", eventName, eventParams);
  } catch (error) {
    console.error("Google Analytics error:", error);
  }
};

export const setGAUserId = (deviceId: string) => {
  if (
    typeof window === "undefined" ||
    typeof (window as any).gtag !== "function"
  ) {
    return;
  }

  try {
    (window as any).gtag("config", "G-R3X3NHP7VE", {
      user_id: deviceId,
    });
  } catch (error) {
    console.error("Google Analytics user ID error:", error);
  }
};

export const setGAUserProperties = (properties: Record<string, any>) => {
  if (
    typeof window === "undefined" ||
    typeof (window as any).gtag !== "function"
  ) {
    return;
  }

  try {
    (window as any).gtag("set", "user_properties", properties);
  } catch (error) {
    console.error("Google Analytics user properties error:", error);
  }
};

export const trackPageVisit = async (
  route: string,
  additionalData?: Partial<PageVisitData>,
) => {
  if (typeof window === "undefined") return;

  const data: PageVisitData = {
    route,
    fullUrl: window.location.href,
    timestamp: new Date().toISOString(),
    deviceInfo: getDeviceInfo(),
    sessionId: getSessionId(),
    deviceId: getDeviceId(),
    referrer: document.referrer || "direct",
    ...additionalData,
  };

  sendToGoogleAnalytics("page_view", {
    page_path: route,
    page_location: data.fullUrl,
    device_id: data.deviceId,
    session_id: data.sessionId,
    device_type: data.deviceInfo.deviceType,
    platform: data.deviceInfo.platform,
    is_authenticated: data.isAuthenticated || false,
    referrer: data.referrer,
  });

  setGAUserId(data.deviceId);

  try {
    await fetch("/api/analytics/track", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("Analytics tracking error:", error);
  }
};

export const trackLoginEvent = async (
  eventType: AuthEventType,
  additionalData?: {
    code?: string;
    errorMessage?: string;
  },
) => {
  if (typeof window === "undefined") return;

  const data: LoginEventData = {
    eventType,
    timestamp: new Date().toISOString(),
    deviceInfo: getDeviceInfo(),
    sessionId: getSessionId(),
    deviceId: getDeviceId(),
    fullUrl: window.location.href,
    ...additionalData,
  };

  if (data.code) {
    data.code = data.code.substring(0, 3) + "***";
  }

  const gaEventName =
    eventType === "login_success"
      ? "login"
      : eventType === "login_failure"
        ? "login_failed"
        : "logout";

  sendToGoogleAnalytics(gaEventName, {
    device_id: data.deviceId,
    session_id: data.sessionId,
    device_type: data.deviceInfo.deviceType,
    platform: data.deviceInfo.platform,
    error_message: data.errorMessage || undefined,
  });

  if (eventType === "login_success") {
    setGAUserProperties({
      last_login: new Date().toISOString(),
      device_type: data.deviceInfo.deviceType,
      platform: data.deviceInfo.platform,
    });
  }

  try {
    await fetch("/api/analytics/track-auth", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("Auth tracking error:", error);
  }
};

export const trackQuizResult = async (
  testType: "oral" | "ecrite",
  testNumber: number | string,
  results: {
    totalQuestions: number;
    correctAnswers: number;
    incorrectAnswers: number;
    score: number;
    nclcScore: number;
    maxPossiblePoints: number;
  },
) => {
  if (typeof window === "undefined") return;

  const data: QuizResultData = {
    timestamp: new Date().toISOString(),
    deviceInfo: getDeviceInfo(),
    sessionId: getSessionId(),
    deviceId: getDeviceId(),
    testType,
    testNumber,
    totalQuestions: results.totalQuestions,
    correctAnswers: results.correctAnswers,
    incorrectAnswers: results.incorrectAnswers,
    score: results.score,
    nclcScore: results.nclcScore,
    maxPossiblePoints: results.maxPossiblePoints,
    fullUrl: window.location.href,
  };

  sendToGoogleAnalytics("quiz_completed", {
    test_type: testType,
    test_number: testNumber,
    correct_answers: results.correctAnswers,
    total_questions: results.totalQuestions,
    score: results.score,
    nclc_score: results.nclcScore,
    device_id: data.deviceId,
    session_id: data.sessionId,
    device_type: data.deviceInfo.deviceType,
  });

  try {
    await fetch("/api/analytics/track-quiz-result", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("Quiz result tracking error:", error);
  }
};

export const formatBotMessage = (data: PageVisitData): string => {
  const {
    route,
    fullUrl,
    timestamp,
    deviceInfo,
    sessionId,
    deviceId,
    referrer,
    ipAddress,
    isAuthenticated,
    userId,
  } = data;

  const date = new Date(timestamp);
  const formattedDate = date.toLocaleString("fr-FR");

  let message = "🔔 *Nouvelle visite de page*\n\n";
  message += `📍 *Route:* \`${route}\`\n`;
  message += `🔗 *URL:* ${fullUrl}\n`;
  message += `⏰ *Temps:* ${formattedDate}\n`;
  message += `🔑 *Session ID:* \`${sessionId}\`\n`;
  message += `📱 *Device ID:* \`${deviceId}\`\n`;
  if (ipAddress) {
    message += `🌐 *IP Address:* \`${ipAddress}\`\n`;
  }
  message += `🔙 *Référent:* ${referrer}\n\n`;

  message += `📱 *Appareil:*\n`;
  message += `  • Type: ${deviceInfo.deviceType}\n`;
  message += `  • Platform: ${deviceInfo.platform}\n`;
  message += `  • Résolution: ${deviceInfo.screenResolution}\n`;
  message += `  • Langue: ${deviceInfo.language}\n`;
  message += `  • Tactile: ${deviceInfo.isTouchDevice ? "Oui" : "Non"}\n`;
  message += `  • User Agent: \`${deviceInfo.userAgent.substring(
    0,
    50,
  )}...\`\n\n`;

  if (typeof isAuthenticated !== "undefined") {
    message += `🔐 *Authentification:* ${
      isAuthenticated ? "✅ Connecté" : "❌ Non connecté"
    }\n`;
  }

  if (userId) {
    message += `👤 *User ID:* \`${userId}\`\n`;
  }

  return message;
};

export const formatLoginEventMessage = (data: LoginEventData): string => {
  const {
    eventType,
    timestamp,
    deviceInfo,
    sessionId,
    deviceId,
    code,
    errorMessage,
    fullUrl,
    ipAddress,
  } = data;

  const date = new Date(timestamp);
  const formattedDate = date.toLocaleString("fr-FR");

  let emoji = "🔐";
  let title = "";

  switch (eventType) {
    case "login_success":
      emoji = "✅";
      title = "Connexion réussie";
      break;
    case "login_failure":
      emoji = "❌";
      title = "Échec de connexion";
      break;
    case "logout":
      emoji = "🚪";
      title = "Déconnexion";
      break;
  }

  let message = `${emoji} *${title}*\n\n`;
  message += `⏰ *Temps:* ${formattedDate}\n`;
  message += `🔑 *Session ID:* \`${sessionId}\`\n`;
  message += `📱 *Device ID:* \`${deviceId}\`\n`;
  if (ipAddress) {
    message += `🌐 *IP Address:* \`${ipAddress}\`\n`;
  }
  message += `🔗 *URL:* ${fullUrl}\n`;

  if (code) {
    message += `🎫 *Code:* \`${code}\`\n`;
  }

  if (errorMessage) {
    message += `⚠️ *Erreur:* ${errorMessage}\n`;
  }

  message += `\n📱 *Appareil:*\n`;
  message += `  • Type: ${deviceInfo.deviceType}\n`;
  message += `  • Platform: ${deviceInfo.platform}\n`;
  message += `  • Résolution: ${deviceInfo.screenResolution}\n`;
  message += `  • Langue: ${deviceInfo.language}\n`;
  message += `  • User Agent: \`${deviceInfo.userAgent.substring(
    0,
    50,
  )}...\`\n`;

  return message;
};

export const formatQuizResultMessage = (data: QuizResultData): string => {
  const {
    timestamp,
    deviceInfo,
    sessionId,
    deviceId,
    testType,
    testNumber,
    totalQuestions,
    correctAnswers,
    incorrectAnswers,
    score,
    nclcScore,
    maxPossiblePoints,
    fullUrl,
    ipAddress,
    userId,
  } = data;

  const date = new Date(timestamp);
  const formattedDate = date.toLocaleString("fr-FR");

  let performanceEmoji = "🎯";
  if (score >= 90) performanceEmoji = "🏆";
  else if (score >= 80) performanceEmoji = "⭐";
  else if (score >= 70) performanceEmoji = "👍";
  else if (score >= 60) performanceEmoji = "📊";
  else performanceEmoji = "📉";

  let message = `${performanceEmoji} *Test Terminé - Résultat*\n\n`;
  message += `📚 *Type:* ${testType === "oral" ? "Oral" : "Écrite"}\n`;
  message += `🔢 *Test #:* ${testNumber}\n`;
  message += `⏰ *Temps:* ${formattedDate}\n\n`;

  message += `📊 *Résultats:*\n`;
  message += `  • Score NCLC: *${nclcScore}/${maxPossiblePoints}*\n`;
  message += `  • Pourcentage: *${score.toFixed(1)}%*\n`;
  message += `  • Réponses correctes: ${correctAnswers}/${totalQuestions}\n`;
  message += `  • Réponses incorrectes: ${incorrectAnswers}\n\n`;

  message += `🔑 *Session ID:* \`${sessionId}\`\n`;
  message += `📱 *Device ID:* \`${deviceId}\`\n`;
  if (ipAddress) {
    message += `🌐 *IP Address:* \`${ipAddress}\`\n`;
  }
  if (userId) {
    message += `👤 *User ID:* \`${userId}\`\n`;
  }
  message += `🔗 *URL:* ${fullUrl}\n\n`;

  message += `📱 *Appareil:*\n`;
  message += `  • Type: ${deviceInfo.deviceType}\n`;
  message += `  • Platform: ${deviceInfo.platform}\n`;
  message += `  • Résolution: ${deviceInfo.screenResolution}\n`;
  message += `  • Langue: ${deviceInfo.language}\n`;

  return message;
};
