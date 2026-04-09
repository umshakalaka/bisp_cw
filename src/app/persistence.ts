import { $authState, authStateRestored } from "@/features/auth/model";
import {
  $customTests,
  customTestsRestored,
} from "@/features/custom-tests/model";
import {
  $hideRepeated,
  hideRepeatedToggled,
} from "@/features/quiz-session/model";

const STORAGE_KEYS = {
  AUTH: "tcf_auth",
  CUSTOM_TESTS: "tcf_custom_tests",
  HIDE_REPEATED: "tcf_hide_repeated",
} as const;

export const initPersistence = () => {
  if (typeof window === "undefined") return;

  const savedAuth = localStorage.getItem(STORAGE_KEYS.AUTH);
  if (savedAuth) {
    try {
      const parsedAuth = JSON.parse(savedAuth);
      authStateRestored(parsedAuth);
    } catch (e) {
      console.error("Failed to restore auth state", e);
    }
  } else {
  }

  const savedCustomTests = localStorage.getItem(STORAGE_KEYS.CUSTOM_TESTS);
  if (savedCustomTests) {
    try {
      const parsedTests = JSON.parse(savedCustomTests);
      customTestsRestored(parsedTests);
    } catch (e) {
      console.error("Failed to restore custom tests", e);
    }
  }

  const savedHideRepeated = localStorage.getItem(STORAGE_KEYS.HIDE_REPEATED);
  if (savedHideRepeated === "true" && !$hideRepeated.getState()) {
    hideRepeatedToggled();
  }

  $authState.watch((state) => {
    localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(state));
  });

  $customTests.watch((tests) => {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_TESTS, JSON.stringify(tests));
  });

  $hideRepeated.watch((value) => {
    localStorage.setItem(STORAGE_KEYS.HIDE_REPEATED, String(value));
  });
};
