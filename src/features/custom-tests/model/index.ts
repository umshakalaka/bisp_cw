import { createEvent, createStore, sample, combine } from "effector";
import type { CustomTest, SavedQuestion, TestType } from "@/types/quiz";

const MAX_QUESTIONS_PER_TEST = 10;

export const questionSaveRequested = createEvent<SavedQuestion>();
export const questionRemoved = createEvent<{
  testId: string;
  questionNumber: number;
  testNumber: string;
}>();
export const customTestSelected = createEvent<string>();
export const customTestDeleted = createEvent<string>();
export const customTestRenamed = createEvent<{
  testId: string;
  name: string;
}>();
export const customTestShuffled = createEvent<string>();
export const customTestsRestored = createEvent<CustomTest[]>();
export const customTestStartRequested = createEvent<string>();
export const customTestFilterChanged = createEvent<TestType | "all">();
export const recentSaveDismissed = createEvent();

export const $customTests = createStore<CustomTest[]>([]);
export const $selectedCustomTestId = createStore<string | null>(null);
export const $customTestFilter = createStore<TestType | "all">("oral");
export const $hasRecentSave = createStore<boolean>(false);

export const $filteredCustomTests = combine(
  $customTests,
  $customTestFilter,
  (tests, filter) => {
    if (filter === "all") return tests;
    return tests.filter((test) => test.testType === filter);
  }
);

export const $selectedCustomTest = combine(
  $customTests,
  $selectedCustomTestId,
  (tests, selectedId) => {
    if (!selectedId) return null;
    return tests.find((test) => test.id === selectedId) || null;
  }
);

export const $questionLocation = createStore<
  Map<string, { testId: string; testName: string }>
>(new Map());

sample({
  clock: $customTests,
  fn: (tests) => {
    const locationMap = new Map<string, { testId: string; testName: string }>();
    tests.forEach((test) => {
      test.questions.forEach((q) => {
        const key = `${q.testType}-${q.testNumber}-${q.questionNumber}`;
        locationMap.set(key, { testId: test.id, testName: test.name });
      });
    });
    return locationMap;
  },
  target: $questionLocation,
});

$customTests.on(customTestsRestored, (_, tests) => tests);

$hasRecentSave.on(questionSaveRequested, () => true);
$hasRecentSave.on(recentSaveDismissed, () => false);

$customTests.on(questionSaveRequested, (tests, question) => {
  const testType = question.testType;

  let targetTest = tests.find(
    (test) =>
      test.testType === testType &&
      test.questions.length < MAX_QUESTIONS_PER_TEST
  );

  if (!targetTest) {

    const testNumber = tests.filter((t) => t.testType === testType).length + 1;
    const typeLabel = testType === "oral" ? "CO" : "CE";
    targetTest = {
      id: `custom-${testType}-${Date.now()}`,
      testType,
      name: `Test Personnalisé ${typeLabel} #${testNumber}`,
      questions: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    tests = [...tests, targetTest];
  }

  const existingIndex = targetTest.questions.findIndex(
    (q) =>
      q.testNumber === question.testNumber &&
      q.questionNumber === question.questionNumber
  );

  if (existingIndex === -1) {

    targetTest = {
      ...targetTest,
      questions: [...targetTest.questions, question],
      updatedAt: Date.now(),
    };

    return tests.map((t) => (t.id === targetTest!.id ? targetTest! : t));
  }

  return tests;
});

$customTests.on(
  questionRemoved,
  (tests, { testId, questionNumber, testNumber }) => {
    return tests
      .map((test) => {
        if (test.id !== testId) return test;

        return {
          ...test,
          questions: test.questions.filter(
            (q) =>
              !(
                q.questionNumber === questionNumber &&
                q.testNumber === testNumber
              )
          ),
          updatedAt: Date.now(),
        };
      })
      .filter((test) => test.questions.length > 0);
  }
);

$customTests.on(customTestDeleted, (tests, testId) => {
  return tests.filter((test) => test.id !== testId);
});

$customTests.on(customTestRenamed, (tests, { testId, name }) => {
  return tests.map((test) => {
    if (test.id !== testId) return test;
    return {
      ...test,
      name,
      updatedAt: Date.now(),
    };
  });
});

$customTests.on(customTestShuffled, (tests, testId) => {
  return tests.map((test) => {
    if (test.id !== testId) return test;

    const shuffledQuestions = [...test.questions];
    for (let i = shuffledQuestions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledQuestions[i], shuffledQuestions[j]] = [
        shuffledQuestions[j],
        shuffledQuestions[i],
      ];
    }

    return {
      ...test,
      questions: shuffledQuestions,
      updatedAt: Date.now(),
    };
  });
});

$selectedCustomTestId.on(customTestSelected, (_, testId) => testId);

$customTestFilter.on(customTestFilterChanged, (_, filter) => filter);

export const getQuestionLocation = (
  testType: TestType,
  testNumber: string,
  questionNumber: number
): { testId: string; testName: string } | null => {
  const key = `${testType}-${testNumber}-${questionNumber}`;
  const locationMap = $questionLocation.getState();
  return locationMap.get(key) || null;
};
