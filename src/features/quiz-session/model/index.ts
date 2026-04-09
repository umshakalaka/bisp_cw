import {
  createEvent,
  createStore,
  createEffect,
  sample,
  combine,
} from "effector";
import { reset } from "patronum";
import type { QuizTest, TestType, UserAnswer, CustomTest } from "@/types/quiz";

export const testTypeSelected = createEvent<TestType>();
export const testNumberSelected = createEvent<string>();
export const testStartRequested = createEvent();
export const hideRepeatedToggled = createEvent();
export const questionAnswered = createEvent<{
  questionIndex: number;
  answer: string;
}>();
export const nextQuestionClicked = createEvent();
export const prevQuestionClicked = createEvent();
export const questionSelected = createEvent<number>();
export const answerRevealToggled = createEvent();
export const autoPlayToggled = createEvent();
export const testFinishRequested = createEvent();
export const testRestarted = createEvent();
export const homeRequested = createEvent();
export const customTestLoaded = createEvent<CustomTest>();

export const loadTestDataFx = createEffect<
  { testType: TestType; testNumber: string },
  QuizTest,
  Error
>(async ({ testType, testNumber }) => {
  const prefix = testType === "ecrite" ? "ecrite-" : "";
  const folder = testType === "ecrite" ? "quiz_data_ecrite" : "quiz_data";
  const response = await fetch(`/${folder}/${prefix}test-${testNumber}.json`);

  if (!response.ok) throw new Error("Failed to load test data");
  return await response.json();
});

export const $testType = createStore<TestType>("oral");
export const $selectedTestNumber = createStore<string>("1");
export const $hideRepeated = createStore<boolean>(false);
export const $testData = createStore<QuizTest | null>(null);
export const $currentQuestionIndex = createStore<number>(0);
export const $userAnswers = createStore<UserAnswer>({});
export const $isTestActive = createStore<boolean>(false);
export const $answerRevealed = createStore<boolean>(false);
export const $autoPlayEnabled = createStore<boolean>(false);
export const $testStartTime = createStore<number | null>(null);
export const $isCustomTest = createStore<boolean>(false);
export const $isCustomTestLoading = createStore<boolean>(false);

export const $isTestLoading = combine(
  loadTestDataFx.pending,
  $isCustomTestLoading,
  (regularLoading, customLoading) => regularLoading || customLoading,
);

export const $currentQuestion = combine(
  $testData,
  $currentQuestionIndex,
  (testData, index) => testData?.questions[index] || null,
);

export const $progress = combine(
  $currentQuestionIndex,
  $testData,
  (index, testData) => {
    if (!testData) return { current: 0, total: 0, percentage: 0 };
    const current = index + 1;
    const total = testData.questions.length;
    return {
      current,
      total,
      percentage: Math.round((current / total) * 100),
    };
  },
);

export const $canNavigatePrev = $currentQuestionIndex.map((index) => index > 0);

export const $canNavigateNext = combine(
  $currentQuestionIndex,
  $testData,
  (index, testData) => {
    if (!testData) return false;
    return index < testData.questions.length - 1;
  },
);

export const $isLastQuestion = combine(
  $currentQuestionIndex,
  $testData,
  (index, testData) => {
    if (!testData) return false;
    return index === testData.questions.length - 1;
  },
);

export const $currentAnswer = combine(
  $userAnswers,
  $currentQuestionIndex,
  (answers, index) => answers[index] || null,
);

$testType.on(testTypeSelected, (_, type) => type);
$selectedTestNumber.on(testNumberSelected, (_, number) => number);
$hideRepeated.on(hideRepeatedToggled, (state) => !state);

sample({
  clock: testStartRequested,
  fn: () => {},
  target: [
    $currentQuestionIndex.reinit,
    $userAnswers.reinit,
    $answerRevealed.reinit,
    $autoPlayEnabled.reinit,
  ],
});

sample({
  clock: testStartRequested,
  source: { testType: $testType, testNumber: $selectedTestNumber },
  fn: (data) => {
    return data;
  },
  target: loadTestDataFx,
});

sample({
  clock: loadTestDataFx.doneData,
  source: $hideRepeated,
  fn: (hideRepeated, data): QuizTest => {
    if (!hideRepeated) return data;
    return {
      ...data,
      questions: data.questions.filter((q) => (q.repeatedCount ?? 0) === 0),
    };
  },
  target: $testData,
});

sample({
  clock: loadTestDataFx.doneData,
  fn: () => true,
  target: $isTestActive,
});

sample({
  clock: loadTestDataFx.doneData,
  fn: () => false,
  target: $isCustomTest,
});

sample({
  clock: loadTestDataFx.doneData,
  fn: () => Date.now(),
  target: $testStartTime,
});

$isCustomTestLoading.on(customTestLoaded, () => true);

sample({
  clock: customTestLoaded,
  fn: (customTest): QuizTest => ({
    testNumber: customTest.name,
    questions: customTest.questions.map((q) => q.questionData),
  }),
  target: $testData,
});

sample({
  clock: customTestLoaded,
  fn: (customTest) => customTest.testType,
  target: $testType,
});

sample({
  clock: customTestLoaded,
  fn: (customTest) => customTest.name,
  target: $selectedTestNumber,
});

sample({
  clock: customTestLoaded,
  fn: () => 0,
  target: $currentQuestionIndex,
});

sample({
  clock: customTestLoaded,
  fn: () => ({}),
  target: $userAnswers,
});

sample({
  clock: customTestLoaded,
  fn: () => true,
  target: [$isTestActive, $isCustomTest],
});

sample({
  clock: customTestLoaded,
  fn: () => Date.now(),
  target: $testStartTime,
});

sample({
  clock: customTestLoaded,
  fn: () => false,
  target: $isCustomTestLoading,
});

$userAnswers.on(questionAnswered, (answers, { questionIndex, answer }) => ({
  ...answers,
  [questionIndex]: answer,
}));

$currentQuestionIndex.on(nextQuestionClicked, (index) => index + 1);
$currentQuestionIndex.on(prevQuestionClicked, (index) =>
  Math.max(0, index - 1),
);
$currentQuestionIndex.on(questionSelected, (_, index) => index);

$answerRevealed.on(answerRevealToggled, (state) => !state);
$autoPlayEnabled.on(autoPlayToggled, (state) => !state);

sample({
  clock: [nextQuestionClicked, prevQuestionClicked, questionSelected],
  fn: () => false,
  target: $answerRevealed,
});

reset({
  clock: [testRestarted, homeRequested],
  target: [
    $testData,
    $currentQuestionIndex,
    $userAnswers,
    $isTestActive,
    $answerRevealed,
    $autoPlayEnabled,
    $testStartTime,
    $isCustomTest,
    $testType,
    $selectedTestNumber,
  ],
});
