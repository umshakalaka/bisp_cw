import React from "react";
import { Button } from "antd";
import { useUnit } from "effector-react";
import {
  $resultsTestData,
  $resultsCurrentQuestion,
  $results,
} from "@/features/results/model";
import styles from "./ResultsQuestionGrid.module.css";

interface ResultsQuestionGridProps {
  onSelectQuestion: (index: number) => void;
}

export const ResultsQuestionGrid: React.FC<ResultsQuestionGridProps> = ({
  onSelectQuestion,
}) => {
  const [testData, currentIndex, results] = useUnit([
    $resultsTestData,
    $resultsCurrentQuestion,
    $results,
  ]);

  if (!testData || !results) return null;

  return (
    <div className={styles.grid}>
      {testData.questions.map((q, idx) => {
        const result = results.questionResults.find(
          (r) => r.questionNumber === q.questionNumber
        );
        const isCurrent = idx === currentIndex;
        const isCorrect = result?.isCorrect;
        const isAnswered = result?.userAnswer !== null;

        return (
          <Button
            key={q.questionNumber}
            className={`${styles.button} ${isCurrent ? styles.current : ""} ${
              isCorrect ? styles.correct : isAnswered ? styles.incorrect : ""
            }`}
            onClick={() => onSelectQuestion(idx)}
          >
            {idx + 1}
          </Button>
        );
      })}
    </div>
  );
};
