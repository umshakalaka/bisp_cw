import { createEvent, createStore, createEffect, sample } from "effector";
import type { AuthState } from "@/types/quiz";

export const loginRequested = createEvent<string>();
export const logoutRequested = createEvent();
export const sessionVerified = createEvent<boolean>();
export const authStateLoaded = createEvent<AuthState>();

export const validateCodeFx = createEffect<
  string,
  { valid: boolean; message?: string },
  Error
>(async (code: string) => {
  try {
    const response = await fetch("/.netlify/functions/validate-code", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code }),
    });

    return await response.json();
  } catch (error) {
    console.error("Validation error:", error);
    throw error;
  }
});

export const $authState = createStore<AuthState>({
  isAuthenticated: false,
  code: null,
  authTime: null,
});

export const $isAuthenticated = $authState.map(
  (state) => state.isAuthenticated,
);
export const $authError = createStore<string | null>(null);

sample({
  clock: loginRequested,
  target: validateCodeFx,
});

sample({
  clock: validateCodeFx.done,
  filter: ({ result }) => result.valid,
  fn: ({ params }) => ({
    isAuthenticated: true,
    code: params,
    authTime: Date.now(),
  }),
  target: $authState,
});

sample({
  clock: validateCodeFx.done,
  filter: ({ result }) => !result.valid,
  fn: ({ result }) => result.message || "Code invalide",
  target: $authError,
});

sample({
  clock: validateCodeFx.fail,
  fn: () => "Erreur de connexion",
  target: $authError,
});

sample({
  clock: logoutRequested,
  fn: () => ({
    isAuthenticated: false,
    code: null,
    authTime: null,
  }),
  target: $authState,
});

$authError.on(loginRequested, () => null);

$authState.on(authStateLoaded, (_, savedAuth) => savedAuth);

if (typeof window !== "undefined") {
  const savedAuth = localStorage.getItem("tcf_auth");
  if (savedAuth) {
    try {
      const parsedAuth = JSON.parse(savedAuth);
      authStateLoaded(parsedAuth);
    } catch (e) {
      console.error("Failed to load auth state", e);
    }
  }

  $authState.watch((state) => {
    localStorage.setItem("tcf_auth", JSON.stringify(state));
  });
}
