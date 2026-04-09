import { createRouter } from "effector-router";

export const routes = {
  home: "/",
  login: "/login",
  quiz: "/quiz",
  results: "/results",
} as const;

export const router = createRouter({
  routes,
});

export const $currentRoute = router.path;
