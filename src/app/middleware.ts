import { createEvent, createStore, sample } from "effector";
import { $isAuthenticated } from "@/features/auth/model";

export type RouteConfig = {
  path: string;
  requiresAuth: boolean;
};

export const routeConfigs: Record<string, RouteConfig> = {
  home: { path: "/", requiresAuth: false },
  quiz: { path: "/quiz", requiresAuth: true },
  quizDynamic: { path: "/quiz/[type]/[number]", requiresAuth: true },
  results: { path: "/results", requiresAuth: true },
};

export const routeAttempted = createEvent<string>();
export const routeAllowed = createEvent<string>();
export const routeBlocked = createEvent<string>();

export const $currentRouteAttempt = createStore<string | null>(null);

const requiresAuth = (path: string): boolean => {

  const exactMatch = Object.values(routeConfigs).find(
    (config) => config.path === path
  );
  if (exactMatch) {
    return exactMatch.requiresAuth;
  }

  if (path.startsWith("/quiz/") && path.split("/").length === 4) {
    return routeConfigs.quizDynamic.requiresAuth;
  }

  if (path.startsWith("/quiz")) {
    return routeConfigs.quiz.requiresAuth;
  }

  if (path.startsWith("/results")) {
    return routeConfigs.results.requiresAuth;
  }

  return false;
};

$currentRouteAttempt.on(routeAttempted, (_, path) => path);

sample({
  clock: routeAttempted,
  source: $isAuthenticated,
  fn: (isAuthenticated, path) => ({ isAuthenticated, path }),
  target: createEvent<{ isAuthenticated: boolean; path: string }>(),
});

sample({
  clock: routeAttempted,
  source: $isAuthenticated,
  filter: (isAuthenticated, path) => {
    const needsAuth = requiresAuth(path);
    return !needsAuth || isAuthenticated;
  },
  fn: (_, path) => path,
  target: routeAllowed,
});

sample({
  clock: routeAttempted,
  source: $isAuthenticated,
  filter: (isAuthenticated, path) => {
    const needsAuth = requiresAuth(path);
    return needsAuth && !isAuthenticated;
  },
  fn: (_, path) => path,
  target: routeBlocked,
});

export const $shouldRedirectToHome = createStore<boolean>(false);

$shouldRedirectToHome.on(routeBlocked, () => true);
$shouldRedirectToHome.on(routeAllowed, () => false);
