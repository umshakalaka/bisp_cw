export interface QuizAnswer {
  option: string;
  text: string;
}

export interface QuizQuestion {
  questionNumber: number;
  questionText: string;
  answers: QuizAnswer[];
  audioFile?: string;
  imageFile?: string;
  correctAnswer: string;
  transcript?: string;

  repeatedCount?: number;
}

export interface QuizTest {
  testNumber: string;
  testUrl?: string;
  questions: QuizQuestion[];
}

export type UserAnswer = Record<number, string>;

export type TestType = "oral" | "ecrite";

export interface MarkingSchemeSection {
  start: number;
  end: number;
  pointsPerQuestion: number;
}

export interface TestResult {
  totalQuestions: number;
  correctAnswers: number;
  totalPoints: number;
  userAnswers: UserAnswer[];
  elapsedTime: number;
}

export interface AuthState {
  isAuthenticated: boolean;
  code: string | null;
  authTime: number | null;
}

export interface SavedQuestion {
  questionNumber: number;
  testType: TestType;
  testNumber: string;
  questionData: QuizQuestion;
}

export interface CustomTest {
  id: string;
  testType: TestType;
  name: string;
  questions: SavedQuestion[];
  createdAt: number;
  updatedAt: number;
}

export interface CustomTestsState {
  tests: CustomTest[];
  activeTestId: string | null;
}
