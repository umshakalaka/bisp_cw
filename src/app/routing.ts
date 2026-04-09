import { createEvent, sample } from "effector";
import {
  testStartRequested,
  homeRequested,
  testFinishRequested,
  $testType,
  $selectedTestNumber,
  $isCustomTest,
} from "@/features/quiz-session/model";
import {
  retestRequested,
  homeFromResultsRequested,
} from "@/features/results/model";

export const navigateToQuiz = createEvent<{
  testType: string;
  testNumber: string;
}>();
export const navigateToResults = createEvent();
export const navigateToHome = createEvent();
export const navigateToCustomTests = createEvent();

sample({
  clock: testStartRequested,
  source: { testType: $testType, testNumber: $selectedTestNumber },
  fn: ({ testType, testNumber }) => {
    return { testType, testNumber };
  },
  target: navigateToQuiz,
});

sample({
  clock: testFinishRequested,
  target: navigateToResults,
});

sample({
  clock: homeRequested,
  source: $isCustomTest,
  filter: (isCustom) => isCustom,
  target: navigateToCustomTests,
});

sample({
  clock: homeRequested,
  source: $isCustomTest,
  filter: (isCustom) => !isCustom,
  target: navigateToHome,
});

sample({
  clock: homeFromResultsRequested,
  target: navigateToHome,
});

sample({
  clock: retestRequested,
  target: navigateToHome,
});

sample({
  clock: homeFromResultsRequested,
  target: homeRequested,
});
