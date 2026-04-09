import { createEvent, createStore, createEffect, sample } from "effector";
import { reset } from "patronum";
import type { QuizTest, TestType, UserAnswer } from "@/types/quiz";

export const testTypeChanged = createEvent<TestType>();
export const testNumberSelected = createEvent<string>();
export const testStarted = createEvent();
export const questionAnswered = createEvent<{
  questionNumber: number;
  answer: string;
}>();
export const nextQuestion = createEvent();
export const prevQuestion = createEvent();
export const goToQuestion = createEvent<number>();
export const testFinished = createEvent();
export const testRestarted = createEvent();
export const answerRevealed = createEvent();
export const autoPlayToggled = createEvent();
export const returnHome = createEvent();

export const loadTestDataFx = createEffect<
  { testType: TestType; testNumber: string },
  QuizTest,
  Error
>(async ({ testType, testNumber }) => {
  const prefix = testType === "ecrite" ? "ecrite-" : "";
  const response = await fetch(
    `/quiz_data${
      testType === "ecrite" ? "_ecrite" : ""
    }/${prefix}test-${testNumber}.json`
  );

  if (!response.ok) {
    throw new Error("Failed to load test data");
  }

  return await response.json();
});

export const $testType = createStore<TestType>("oral");
export const $selectedTestNumber = createStore<string>("1");
export const $testData = createStore<QuizTest | null>(null);
export const $currentQuestionIndex = createStore<number>(0);
export const $userAnswers = createStore<UserAnswer>({});
export const $isTestActive = createStore<boolean>(false);
export const $answerRevealed = createStore<boolean>(false);
export const $autoPlayEnabled = createStore<boolean>(false);
export const $testStartTime = createStore<number | null>(null);
export const $elapsedTime = createStore<number>(0);

export const $currentQuestion = sample({
  clock: [$testData, $currentQuestionIndex],
  source: { testData: $testData, index: $currentQuestionIndex },
  fn: ({ testData, index }) => {
    if (!testData) return null;
    return testData.questions[index] || null;
  },
});

export const $progress = sample({
  clock: [$currentQuestionIndex, $testData],
  source: { index: $currentQuestionIndex, testData: $testData },
  fn: ({ index, testData }) => {
    if (!testData) return { current: 0, total: 0, percentage: 0 };
    const total = testData.questions.length;
    const current = index + 1;
    const percentage = (current / total) * 100;
    return { current, total, percentage };
  },
});

export const $canGoPrev = $currentQuestionIndex.map((index) => index > 0);
export const $canGoNext = sample({
  clock: [$currentQuestionIndex, $testData],
  source: { index: $currentQuestionIndex, testData: $testData },
  fn: ({ index, testData }) => {
    if (!testData) return false;
    return index < testData.questions.length - 1;
  },
});

export const $isLastQuestion = sample({
  clock: [$currentQuestionIndex, $testData],
  source: { index: $currentQuestionIndex, testData: $testData },
  fn: ({ index, testData }) => {
    if (!testData) return false;
    return index === testData.questions.length - 1;
  },
});

$testType.on(testTypeChanged, (_, testType) => testType);
$selectedTestNumber.on(testNumberSelected, (_, testNumber) => testNumber);

sample({
  clock: testStarted,
  source: { testType: $testType, testNumber: $selectedTestNumber },
  target: loadTestDataFx,
});

sample({
  clock: loadTestDataFx.doneData,
  target: $testData,
});

sample({
  clock: loadTestDataFx.done,
  fn: () => true,
  target: $isTestActive,
});

sample({
  clock: loadTestDataFx.done,
  fn: () => Date.now(),
  target: $testStartTime,
});

$userAnswers.on(questionAnswered, (answers, { questionNumber, answer }) => {
  return {
    ...answers,
    [questionNumber]: answer,
  };
});

$currentQuestionIndex.on(nextQuestion, (index) => index + 1);
$currentQuestionIndex.on(prevQuestion, (index) => Math.max(0, index - 1));
$currentQuestionIndex.on(goToQuestion, (_, index) => index);

$answerRevealed.on(answerRevealed, (state) => !state);
$autoPlayEnabled.on(autoPlayToggled, (state) => !state);

reset({
  clock: [testRestarted, returnHome],
  target: [
    $currentQuestionIndex,
    $userAnswers,
    $isTestActive,
    $testData,
    $answerRevealed,
    $testStartTime,
  ],
});

if (typeof window !== "undefined") {

  const savedTestType = localStorage.getItem("tcf_test_type");
  if (
    savedTestType &&
    (savedTestType === "oral" || savedTestType === "ecrite")
  ) {
    try {
      testTypeChanged(savedTestType as TestType);
    } catch (e) {
      console.error("Failed to load test type", e);
    }
  }

  const savedTestNumber = localStorage.getItem("tcf_test_number");
  if (savedTestNumber) {
    try {
      testNumberSelected(savedTestNumber);
    } catch (e) {
      console.error("Failed to load test number", e);
    }
  }

  $testType.watch((state) => {
    localStorage.setItem("tcf_test_type", state);
  });

  $selectedTestNumber.watch((state) => {
    localStorage.setItem("tcf_test_number", state);
  });
}
