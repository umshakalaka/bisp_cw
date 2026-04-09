import React from "react";
import { Button } from "antd";
import { useUnit } from "effector-react";
import {
  $testData,
  $currentQuestionIndex,
  $userAnswers,
  questionSelected,
} from "@/features/quiz-session/model";
import styles from "./QuestionGrid.module.css";

export const QuestionGrid: React.FC = () => {
  const [testData, currentIndex, userAnswers, onSelectQuestion] = useUnit([
    $testData,
    $currentQuestionIndex,
    $userAnswers,
    questionSelected,
  ]);

  if (!testData) return null;

  return (
    <div className={styles.grid}>
      {testData.questions.map((q, idx) => {
        const isAnswered = userAnswers[idx] !== undefined;
        const isCurrent = idx === currentIndex;

        return (
          <Button
            key={idx}
            className={`${styles.button} ${isCurrent ? styles.current : ""}`}
            type={isAnswered ? "primary" : "default"}
            onClick={() => onSelectQuestion(idx)}
          >
            {idx + 1}
          </Button>
        );
      })}
    </div>
  );
};
