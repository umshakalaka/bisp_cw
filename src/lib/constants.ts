import type { MarkingSchemeSection } from "@/types/quiz";

export const MARKING_SCHEME_ORAL: MarkingSchemeSection[] = [
  { start: 1, end: 4, pointsPerQuestion: 3 },
  { start: 5, end: 10, pointsPerQuestion: 9 },
  { start: 11, end: 19, pointsPerQuestion: 15 },
  { start: 20, end: 29, pointsPerQuestion: 21 },
  { start: 30, end: 35, pointsPerQuestion: 26 },
  { start: 36, end: 39, pointsPerQuestion: 33 },
];

export const MARKING_SCHEME_ECRITE: MarkingSchemeSection[] = [
  { start: 1, end: 4, pointsPerQuestion: 3 },
  { start: 5, end: 10, pointsPerQuestion: 9 },
  { start: 11, end: 19, pointsPerQuestion: 15 },
  { start: 20, end: 29, pointsPerQuestion: 21 },
  { start: 30, end: 35, pointsPerQuestion: 26 },
  { start: 36, end: 39, pointsPerQuestion: 33 },
];

export const TOTAL_TESTS_ORAL = 40;
export const TOTAL_TESTS_ECRITE = 40;

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_ATTEMPT_WINDOW = 3600000;
export const CODE_VALIDITY_PERIOD = 30 * 24 * 60 * 60 * 1000;
