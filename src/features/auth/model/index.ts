import { createEvent, createStore, createEffect, sample } from "effector";
import type { AuthState } from "@/types/quiz";
import { trackLoginEvent } from "@/lib/analytics";

function generateDeviceId(): string {
  if (typeof window === "undefined") return "";

  const storedDeviceId = localStorage.getItem("tcf_device_id");
  if (storedDeviceId) {
    return storedDeviceId;
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let canvasFingerprint = "";
  if (ctx) {
    ctx.textBaseline = "top";
    ctx.font = "14px Arial";
    ctx.fillText("TCF Canada 🍁", 2, 2);
    canvasFingerprint = canvas.toDataURL();
  }

  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width + "x" + screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency || "",
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory || "",
    canvasFingerprint,

    Math.random().toString(36).substring(2, 15),
    Date.now().toString(36),
  ];

  const fingerprint = components.join("|");
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }

  const deviceId =
    "dev_" + Math.abs(hash).toString(36) + "_" + Date.now().toString(36);

  localStorage.setItem("tcf_device_id", deviceId);

  return deviceId;
}

function getDeviceId(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("tcf_device_id") || generateDeviceId();
}

export const loginSubmitted = createEvent<string>();
export const userLoginAttempted = createEvent<string>();
export const logoutClicked = createEvent();
export const authStateRestored = createEvent<AuthState>();
export const authValidityChecked = createEvent();
export const initialAuthCheckComplete = createEvent();

export const validateCodeFx = createEffect<
  string,
  {
    valid: boolean;
    message?: string;
    deviceMismatch?: boolean;
    alertTitle?: string;
    alertMessage?: string;
  },
  Error
>(async (code: string) => {
  try {
    const deviceId = getDeviceId();

    const response = await fetch("/api/validate-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, deviceId }),
    });

    if (!response.ok) {
      console.error("Validation failed:", response.status, response.statusText);
      const data = await response.json();
      return data;
    }

    const data = await response.json();

    return data;
  } catch (error) {
    console.error("Validation error:", error);
    throw error;
  }
});

export const checkAuthValidityFx = createEffect<void, boolean, Error>(
  async () => {
    const state = $authState.getState();

    if (!state.isAuthenticated || !state.code) {
      return false;
    }

    try {
      const deviceId = getDeviceId();

      const response = await fetch("/api/validate-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: state.code, deviceId }),
      });

      const data = await response.json();

      if (data.deviceMismatch) {
        return false;
      }

      return data.valid === true;
    } catch (error) {
      console.error("Auth validity check error:", error);
      return false;
    }
  },
);

export const $authState = createStore<AuthState>({
  isAuthenticated: false,
  code: null,
  authTime: null,
});
export const $lastSubmittedCode = createStore<string>("");
export const $isUserInitiated = createStore<boolean>(false);

export const $isAuthenticated = $authState.map(
  (state) => state.isAuthenticated,
);
export const $authError = createStore<string | null>(null);
export const $isAuthPending = validateCodeFx.pending;
export const $isCheckingAuthValidity = checkAuthValidityFx.pending;
export const $initialAuthCheckComplete = createStore<boolean>(false);

$lastSubmittedCode.on(loginSubmitted, (_, code) => code);

$isUserInitiated.on(userLoginAttempted, () => true);
$isUserInitiated.on(validateCodeFx.done, () => false);
$isUserInitiated.on(validateCodeFx.fail, () => false);

sample({
  clock: userLoginAttempted,
  target: loginSubmitted,
});

sample({
  clock: loginSubmitted,
  target: validateCodeFx,
});

sample({
  clock: validateCodeFx.doneData,
  source: $lastSubmittedCode,
  filter: (_, result) => result.valid === true,
  fn: (code) => ({
    isAuthenticated: true,
    code,
    authTime: Date.now(),
  }),
  target: $authState,
});

const $lastUserCode = createStore<string>("");
$lastUserCode.on(userLoginAttempted, (prevCode, newCode) => {
  return newCode;
});

sample({
  clock: validateCodeFx.doneData,
  source: { submittedCode: $lastSubmittedCode, userCode: $lastUserCode },
  filter: ({ submittedCode, userCode }, result) => {
    return (
      result.valid === true && submittedCode === userCode && userCode !== ""
    );
  },
  fn: ({ submittedCode }) => {
    trackLoginEvent("login_success", {
      code: submittedCode,
    });
  },
});

sample({
  clock: validateCodeFx.doneData,
  filter: ({ valid }) => !valid,
  fn: ({ message }) => message || "Code invalide",
  target: $authError,
});

sample({
  clock: validateCodeFx.doneData,
  source: { submittedCode: $lastSubmittedCode, userCode: $lastUserCode },
  filter: ({ submittedCode, userCode }, result) => {
    return !result.valid && submittedCode === userCode && userCode !== "";
  },
  fn: ({ submittedCode }, result) => {
    trackLoginEvent("login_failure", {
      code: submittedCode,
      errorMessage: result.message || "Code invalide",
    });
  },
});

sample({
  clock: validateCodeFx.failData,
  fn: () => "Erreur de connexion",
  target: $authError,
});

sample({
  clock: validateCodeFx.failData,
  source: { submittedCode: $lastSubmittedCode, userCode: $lastUserCode },
  filter: ({ submittedCode, userCode }) =>
    submittedCode === userCode && userCode !== "",
  fn: ({ submittedCode }) => {
    trackLoginEvent("login_failure", {
      code: submittedCode,
      errorMessage: "Erreur de connexion",
    });
  },
});

sample({
  clock: logoutClicked,
  fn: () => ({
    isAuthenticated: false,
    code: null,
    authTime: null,
  }),
  target: $authState,
});

sample({
  clock: logoutClicked,
  fn: () => {
    trackLoginEvent("logout");
  },
});

sample({
  clock: checkAuthValidityFx.doneData,
  filter: (valid) => !valid,
  target: logoutClicked,
});

sample({
  clock: [
    checkAuthValidityFx.done,
    checkAuthValidityFx.fail,
    initialAuthCheckComplete,
  ],
  fn: () => true,
  target: $initialAuthCheckComplete,
});

sample({
  clock: loginSubmitted,
  fn: () => null,
  target: $authError,
});

sample({
  clock: authStateRestored,
  target: $authState,
});
