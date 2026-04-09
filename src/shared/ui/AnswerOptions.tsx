import React from "react";
import { Card, Radio, Space } from "antd";
import { CheckOutlined } from "@ant-design/icons";
import type { QuizAnswer } from "@/types/quiz";
import styles from "./AnswerOptions.module.css";

interface AnswerOptionsProps {
  answers: QuizAnswer[];
  selectedAnswer: string | null;
  correctAnswer?: string;
  isRevealed: boolean;
  onSelect: (answer: string) => void;
}

export const AnswerOptions: React.FC<AnswerOptionsProps> = ({
  answers,
  selectedAnswer,
  correctAnswer,
  isRevealed,
  onSelect,
}) => {
  return (
    <Radio.Group
      value={selectedAnswer}
      onChange={(e) => onSelect(e.target.value)}
      className={styles.group}
    >
      <Space orientation="vertical" style={{ width: "100%" }}>
        {answers.map((answer) => {
          const isSelected = selectedAnswer === answer.option;
          const isCorrect = isRevealed && answer.option === correctAnswer;
          const isWrong =
            isRevealed && isSelected && answer.option !== correctAnswer;

          return (
            <Card
              onClick={() => onSelect(answer.option)}
              key={answer.option}
              className={`${styles.card} ${isCorrect ? styles.correct : ""} ${
                isWrong ? styles.wrong : ""
              } ${isSelected && !isRevealed ? styles.selected : ""}`}
            >
              <Radio value={answer.option}>
                <span className={styles.option}>{answer.option}.</span>{" "}
                {answer.text}
                {isCorrect && <CheckOutlined className={styles.checkIcon} />}
              </Radio>
            </Card>
          );
        })}
      </Space>
    </Radio.Group>
  );
};
