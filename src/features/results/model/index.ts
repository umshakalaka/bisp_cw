import { createStore, createEvent, sample } from "effector";
import { reset } from "patronum";
import {
  $testData,
  $userAnswers,
  $testType,
  testFinishRequested,
} from "@/features/quiz-session/model";
import type { QuizTest } from "@/types/quiz";

const MARKING_SCHEME_ORAL = [
  { start: 1, end: 4, pointsPerQuestion: 3 },
  { start: 5, end: 10, pointsPerQuestion: 9 },
  { start: 11, end: 19, pointsPerQuestion: 15 },
  { start: 20, end: 29, pointsPerQuestion: 21 },
  { start: 30, end: 35, pointsPerQuestion: 26 },
  { start: 36, end: 39, pointsPerQuestion: 33 },
];

const MARKING_SCHEME_ECRITE = [
  { start: 1, end: 4, pointsPerQuestion: 3 },
  { start: 5, end: 10, pointsPerQuestion: 9 },
  { start: 11, end: 19, pointsPerQuestion: 15 },
  { start: 20, end: 29, pointsPerQuestion: 21 },
  { start: 30, end: 35, pointsPerQuestion: 26 },
  { start: 36, end: 40, pointsPerQuestion: 33 },
];

function getPointsForQuestion(
  questionNumber: number,
  testType: "oral" | "ecrite"
): number {
  const scheme =
    testType === "oral" ? MARKING_SCHEME_ORAL : MARKING_SCHEME_ECRITE;

  for (const section of scheme) {
    if (questionNumber >= section.start && questionNumber <= section.end) {
      return section.pointsPerQuestion;
    }
  }

  return 0;
}

interface QuestionResult {
  questionNumber: number;
  userAnswer: string | null;
  correctAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
  maxPoints: number;
}

interface TestResults {
  totalQuestions: number;
  answeredQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  score: number;
  nclcScore: number;
  maxPossiblePoints: number;
  questionResults: QuestionResult[];
}

export const resultsRequested = createEvent();
export const retestRequested = createEvent();
export const homeFromResultsRequested = createEvent();
export const resultsQuestionSelected = createEvent<number>();
export const resultsNextQuestion = createEvent();
export const resultsPrevQuestion = createEvent();
export const resultsAutoPlayToggled = createEvent();

export const $results = createStore<TestResults | null>(null);
export const $resultsTestData = createStore<QuizTest | null>(null);
export const $resultsCurrentQuestion = createStore<number>(0);
export const $resultsAutoPlayEnabled = createStore<boolean>(false);

sample({
  clock: testFinishRequested,
  source: {
    testData: $testData,
    userAnswers: $userAnswers,
    testType: $testType,
  },
  filter: ({ testData }) => testData !== null,
  fn: ({ testData, userAnswers, testType }) => {
    if (!testData) return null;

    const questionResults: QuestionResult[] = testData.questions.map(
      (q, idx) => {
        const userAnswer = userAnswers[idx] || null;
        const isCorrect = userAnswer === q.correctAnswer;
        const maxPoints = getPointsForQuestion(q.questionNumber, testType);
        const pointsEarned = isCorrect ? maxPoints : 0;

        return {
          questionNumber: q.questionNumber,
          userAnswer,
          correctAnswer: q.correctAnswer,
          isCorrect,
          pointsEarned,
          maxPoints,
        };
      }
    );

    const answeredQuestions = Object.keys(userAnswers).length;
    const correctAnswers = questionResults.filter((r) => r.isCorrect).length;
    const incorrectAnswers = answeredQuestions - correctAnswers;
    const score = Math.round(
      (correctAnswers / testData.questions.length) * 100
    );

    const nclcScore = questionResults.reduce(
      (sum, result) => sum + result.pointsEarned,
      0
    );

    const maxPossiblePoints = questionResults.reduce(
      (sum, result) => sum + result.maxPoints,
      0
    );

    return {
      totalQuestions: testData.questions.length,
      answeredQuestions,
      correctAnswers,
      incorrectAnswers,
      score,
      nclcScore,
      maxPossiblePoints,
      questionResults,
    };
  },
  target: $results,
});

sample({
  clock: testFinishRequested,
  source: $testData,
  target: $resultsTestData,
});

export const $hasResults = $results.map((results) => results !== null);
export const $scoreColor = $results.map((results) => {
  if (!results) return "default";
  if (results.score >= 80) return "success";
  if (results.score >= 60) return "warning";
  return "error";
});

$resultsCurrentQuestion.on(resultsQuestionSelected, (_, index) => index);
$resultsCurrentQuestion.on(resultsNextQuestion, (index) => index + 1);
$resultsCurrentQuestion.on(resultsPrevQuestion, (index) =>
  Math.max(0, index - 1)
);

$resultsAutoPlayEnabled.on(resultsAutoPlayToggled, (state) => !state);

sample({
  clock: testFinishRequested,
  fn: () => 0,
  target: $resultsCurrentQuestion,
});

reset({
  clock: [homeFromResultsRequested, retestRequested],
  target: [
    $results,
    $resultsTestData,
    $resultsCurrentQuestion,
    $resultsAutoPlayEnabled,
  ],
});
