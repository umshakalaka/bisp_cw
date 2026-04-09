import React, { useEffect, useRef } from "react";
import { useUnit } from "effector-react";
import { Card, Button, Tag, Statistic, Row, Col } from "antd";
import {
  LeftOutlined,
  RightOutlined,
  CheckCircleOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import {
  $results,
  $resultsTestData,
  $resultsCurrentQuestion,
  $resultsAutoPlayEnabled,
  homeFromResultsRequested,
  resultsQuestionSelected,
  resultsNextQuestion,
  resultsPrevQuestion,
  resultsAutoPlayToggled,
} from "@/features/results/model";
import { $testType, $selectedTestNumber } from "@/features/quiz-session/model";
import { AnswerOptions } from "@/shared/ui/AnswerOptions";
import { ResultsQuestionGrid } from "@/shared/ui/ResultsQuestionGrid";
import { QuestionMedia } from "@/shared/ui/QuestionMedia";
import { Layout } from "@/shared/ui/Layout";
import { trackQuizResult } from "@/lib/analytics";
import styles from "./ResultsView.module.css";

export const ResultsView: React.FC = () => {
  const [
    results,
    testType,
    testNumber,
    testData,
    currentIndex,
    autoPlay,
    onHome,
    onSelectQuestion,
    onNext,
    onPrev,
    onAutoPlay,
  ] = useUnit([
    $results,
    $testType,
    $selectedTestNumber,
    $resultsTestData,
    $resultsCurrentQuestion,
    $resultsAutoPlayEnabled,
    homeFromResultsRequested,
    resultsQuestionSelected,
    resultsNextQuestion,
    resultsPrevQuestion,
    resultsAutoPlayToggled,
  ]);

  const hasTracked = useRef(false);

  useEffect(() => {
    if (!results || !testData) {
      onHome();
    }
  }, [results, testData, onHome]);

  useEffect(() => {
    if (results && testNumber && !hasTracked.current) {
      hasTracked.current = true;
      trackQuizResult(testType, parseInt(testNumber, 10), {
        totalQuestions: results.totalQuestions,
        correctAnswers: results.correctAnswers,
        incorrectAnswers: results.incorrectAnswers,
        score: results.score,
        nclcScore: results.nclcScore,
        maxPossiblePoints: results.maxPossiblePoints,
      });
    }
  }, [results, testType, testNumber]);

  if (!results || !testData) {
    return null;
  }

  const currentQuestion = testData.questions[currentIndex];
  const currentResult = results.questionResults.find(
    (r) => r.questionNumber === currentQuestion?.questionNumber
  );

  const canPrev = currentIndex > 0;
  const canNext = currentIndex < testData.questions.length - 1;

  const subtitle = `NCLC Score: ${results.nclcScore}/${results.maxPossiblePoints} | ${results.score}% (${results.correctAnswers}/${results.totalQuestions})`;

  return (
    <Layout
      testType={testType}
      testNumber={testNumber}
      showAutoPlay={true}
      autoPlay={autoPlay}
      onHome={onHome}
      subtitle={subtitle}
    >
      <div className={styles.content}>
        <Card className={styles.statsCard}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={8}>
              <Statistic
                title="NCLC Score"
                value={results.nclcScore}
                suffix={`/ ${results.maxPossiblePoints}`}
                prefix={<TrophyOutlined />}
                styles={{ content: { color: "#1890ff", fontWeight: "bold" } }}
              />
            </Col>
            <Col xs={24} sm={8}>
              <Statistic
                title="Réponses correctes"
                value={results.correctAnswers}
                suffix={`/ ${results.totalQuestions}`}
                prefix={<CheckCircleOutlined />}
                styles={{ content: { color: "#52c41a" } }}
              />
            </Col>
            <Col xs={24} sm={8}>
              <Statistic
                title="Pourcentage"
                value={results.score}
                suffix="%"
                styles={{
                  content: {
                    color:
                      results.score >= 80
                        ? "#52c41a"
                        : results.score >= 60
                        ? "#faad14"
                        : "#ff4d4f",
                  },
                }}
              />
            </Col>
          </Row>
        </Card>

        <Card className={styles.questionCard}>
          <div className={styles.questionHeader}>
            <Tag color={currentResult?.isCorrect ? "success" : "error"}>
              Question {currentQuestion?.questionNumber}
            </Tag>
            <Tag>
              {currentIndex + 1} / {testData.questions.length}
            </Tag>
            {currentResult && (
              <Tag color="blue">
                Points: {currentResult.pointsEarned}/{currentResult.maxPoints}
              </Tag>
            )}
          </div>

          <QuestionMedia
            testType={testType}
            audioFile={currentQuestion?.audioFile}
            imageFile={currentQuestion?.imageFile}
            autoPlay={autoPlay}
            onAutoPlayToggle={onAutoPlay}
            questionNumber={currentQuestion?.questionNumber || 0}
          />

          {currentQuestion && (
            <AnswerOptions
              answers={currentQuestion.answers}
              selectedAnswer={currentResult?.userAnswer || null}
              correctAnswer={currentQuestion.correctAnswer}
              isRevealed={true}
              onSelect={() => {}}
            />
          )}

          <div className={styles.actions}>
            <Button
              icon={<LeftOutlined />}
              onClick={() => onPrev()}
              disabled={!canPrev}
            >
              Précédent
            </Button>

            <Button
              type="primary"
              icon={<RightOutlined />}
              iconPlacement="end"
              onClick={() => onNext()}
              disabled={!canNext}
            >
              Suivant
            </Button>
          </div>
        </Card>

        <Card className={styles.gridCard} title="Navigation rapide">
          <ResultsQuestionGrid onSelectQuestion={onSelectQuestion} />
        </Card>
      </div>
    </Layout>
  );
};
