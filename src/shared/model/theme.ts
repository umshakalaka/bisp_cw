import { createStore, createEvent } from "effector";

export const themeToggled = createEvent();
export const themeLoaded = createEvent<boolean>();

export const $isDarkMode = createStore<boolean>(false);

$isDarkMode.on(themeToggled, (state) => !state);

$isDarkMode.on(themeLoaded, (_, isDark) => isDark);

if (typeof window !== "undefined") {

  const savedTheme = localStorage.getItem("tcf_theme");
  if (savedTheme === "dark") {
    themeLoaded(true);
  }

  $isDarkMode.watch((isDark) => {
    localStorage.setItem("tcf_theme", isDark ? "dark" : "light");
    document.documentElement.setAttribute(
      "data-theme",
      isDark ? "dark" : "light"
    );
  });
}
