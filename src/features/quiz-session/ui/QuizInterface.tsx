import React, { useEffect, useState } from "react";
import { useUnit } from "effector-react";
import { Card, Button, Spin, Typography, Tooltip, App, Alert, Tag } from "antd";
import {
  LeftOutlined,
  RightOutlined,
  EyeOutlined,
  SaveOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  FileTextOutlined,
  SyncOutlined,
} from "@ant-design/icons";
import {
  $testData,
  $currentQuestion,
  $currentAnswer,
  $canNavigatePrev,
  $canNavigateNext,
  $isLastQuestion,
  $answerRevealed,
  $autoPlayEnabled,
  $testType,
  $selectedTestNumber,
  $isTestLoading,
  $isCustomTest,
  $currentQuestionIndex,
  questionAnswered,
  nextQuestionClicked,
  prevQuestionClicked,
  answerRevealToggled,
  autoPlayToggled,
  testFinishRequested,
  homeRequested,
} from "@/features/quiz-session/model";
import {
  questionSaveRequested,
  questionRemoved,
  $questionLocation,
} from "@/features/custom-tests/model";
import { AnswerOptions } from "@/shared/ui/AnswerOptions";
import { QuestionGrid } from "@/shared/ui/QuestionGrid";
import { QuestionMedia } from "@/shared/ui/QuestionMedia";
import { Layout } from "@/shared/ui/Layout";
import type { SavedQuestion } from "@/types/quiz";
import styles from "./QuizInterface.module.css";

const { Paragraph } = Typography;

export const QuizInterface: React.FC = () => {
  const { message, modal } = App.useApp();

  const [
    testData,
    currentQuestion,
    currentAnswer,
    canPrev,
    canNext,
    isLast,
    revealed,
    autoPlay,
    testType,
    testNumber,
    isLoading,
    isCustomTest,
    currentQuestionIndex,
    questionLocationMap,
    onAnswer,
    onNext,
    onPrev,
    onReveal,
    onAutoPlay,
    onFinish,
    onHome,
    onSaveQuestion,
    onRemoveQuestion,
  ] = useUnit([
    $testData,
    $currentQuestion,
    $currentAnswer,
    $canNavigatePrev,
    $canNavigateNext,
    $isLastQuestion,
    $answerRevealed,
    $autoPlayEnabled,
    $testType,
    $selectedTestNumber,
    $isTestLoading,
    $isCustomTest,
    $currentQuestionIndex,
    $questionLocation,
    questionAnswered,
    nextQuestionClicked,
    prevQuestionClicked,
    answerRevealToggled,
    autoPlayToggled,
    testFinishRequested,
    homeRequested,
    questionSaveRequested,
    questionRemoved,
  ]);

  const [justSaved, setJustSaved] = useState(false);
  const [previousQuestionNumber, setPreviousQuestionNumber] = useState<
    number | null
  >(null);
  const [transcriptVisible, setTranscriptVisible] = useState(false);

  const questionKey = currentQuestion
    ? `${testType}-${testNumber}-${currentQuestion.questionNumber}`
    : null;
  const savedLocation = questionKey
    ? questionLocationMap.get(questionKey)
    : null;

  if (
    currentQuestion &&
    previousQuestionNumber !== null &&
    currentQuestion.questionNumber !== previousQuestionNumber
  ) {
    setJustSaved(false);
    setTranscriptVisible(false);
  }
  if (
    currentQuestion &&
    previousQuestionNumber !== currentQuestion.questionNumber
  ) {
    setPreviousQuestionNumber(currentQuestion.questionNumber);
  }

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const handleSaveQuestion = () => {
    if (!currentQuestion || !testData) return;

    const savedQuestion: SavedQuestion = {
      questionNumber: currentQuestion.questionNumber,
      testType: testType,
      testNumber: testNumber,
      questionData: currentQuestion,
    };

    onSaveQuestion(savedQuestion);
    setJustSaved(true);

    message.success({
      content: "Question sauvegardée dans votre test personnalisé !",
      duration: 4,
    });
  };

  const handleRemoveQuestion = () => {
    if (!currentQuestion || !savedLocation) return;

    modal.confirm({
      title: "Retirer la question",
      content: `Voulez-vous retirer cette question de "${savedLocation.testName}" ?`,
      okText: "Retirer",
      okType: "danger",
      cancelText: "Annuler",
      centered: true,
      onOk: () => {
        onRemoveQuestion({
          testId: savedLocation.testId,
          questionNumber: currentQuestion.questionNumber,
          testNumber: testNumber,
        });
        message.success("Question retirée du test personnalisé");
      },
    });
  };

  if (isLoading && !testData) {
    return (
      <Layout>
        <div className={styles.loading}>
          <Spin size="large" />
          <Paragraph>Chargement du test...</Paragraph>
        </div>
      </Layout>
    );
  }

  if (!testData || !currentQuestion) {
    return (
      <Layout>
        <div className={styles.loading}>
          <Paragraph>
            Impossible de charger le test. Veuillez réessayer.
          </Paragraph>
        </div>
      </Layout>
    );
  }

  const handleFinish = () => {
    modal.confirm({
      title: "Terminer le test",
      content: "Êtes-vous sûr de vouloir terminer le test ?",
      okText: "Oui",
      cancelText: "Non",
      centered: true,
      onOk: () => onFinish(),
    });
  };

  const subtitle = `Question ${currentQuestion.questionNumber} / ${testData.questions.length}`;

  return (
    <Layout
      testType={testType}
      testNumber={testNumber}
      showAutoPlay={true}
      autoPlay={autoPlay}
      onHome={onHome}
      subtitle={subtitle}
    >
      <Card className={styles.questionCard}>
        <QuestionMedia
          testType={testType}
          audioFile={currentQuestion.audioFile}
          imageFile={currentQuestion.imageFile}
          autoPlay={autoPlay}
          onAutoPlayToggle={onAutoPlay}
          questionNumber={currentQuestion.questionNumber}
        />

        <div className={styles.repeatBadge}>
          <Tooltip
            title={`Cette question apparaît dans ${
              currentQuestion.repeatedCount
            } autre${currentQuestion.repeatedCount === 1 ? "" : "s"} test${
              currentQuestion.repeatedCount === 1 ? "" : "s"
            }`}
          >
            <Tag
              icon={<SyncOutlined />}
              color="orange"
              style={{ cursor: "default" }}
            >
              Répétée &times; {currentQuestion.repeatedCount}
            </Tag>
          </Tooltip>
        </div>

        <AnswerOptions
          answers={currentQuestion.answers}
          selectedAnswer={currentAnswer}
          correctAnswer={currentQuestion.correctAnswer}
          isRevealed={revealed}
          onSelect={(answer) =>
            onAnswer({
              questionIndex: currentQuestionIndex,
              answer,
            })
          }
        />

        <div className={styles.actions}>
          <Button
            icon={<LeftOutlined />}
            onClick={() => onPrev()}
            disabled={!canPrev}
          >
            Précédent
          </Button>

          <div className={styles.rightActions}>
            {currentQuestion.transcript && (
              <Tooltip
                title={
                  transcriptVisible
                    ? "Masquer la transcription"
                    : "Afficher la transcription"
                }
              >
                <Button
                  icon={<FileTextOutlined />}
                  onClick={() => setTranscriptVisible(!transcriptVisible)}
                  type={transcriptVisible ? "primary" : "default"}
                >
                  Transcription
                </Button>
              </Tooltip>
            )}

            {!isCustomTest &&
              (savedLocation ? (
                <Tooltip title={`Retirer de "${savedLocation.testName}"`}>
                  <Button
                    icon={<DeleteOutlined />}
                    onClick={handleRemoveQuestion}
                    danger
                  >
                    Retirer
                  </Button>
                </Tooltip>
              ) : (
                <Tooltip title="Sauvegarder cette question dans un test personnalisé">
                  <Button
                    icon={
                      justSaved ? <CheckCircleOutlined /> : <SaveOutlined />
                    }
                    onClick={handleSaveQuestion}
                    type={justSaved ? "default" : "dashed"}
                  >
                    Sauvegarder
                  </Button>
                </Tooltip>
              ))}

            <Button
              icon={<EyeOutlined />}
              onClick={() => onReveal()}
              type={revealed ? "primary" : "dashed"}
            >
              Révéler
            </Button>
          </div>
          {isLast ? (
            <Button type="primary" onClick={handleFinish}>
              Terminer
            </Button>
          ) : (
            <Button
              type="primary"
              icon={<RightOutlined />}
              onClick={() => onNext()}
              disabled={!canNext}
            >
              Suivant
            </Button>
          )}
        </div>

        {transcriptVisible && currentQuestion.transcript && (
          <div
            style={{
              marginTop: "16px",
            }}
          >
            <Alert
              title="La transcription peut contenir des erreurs si la qualité audio est faible."
              type="info"
              showIcon
              style={{
                marginBottom: "12px",
                borderRadius: "6px",
              }}
            />
            <div
              style={{
                padding: "16px",
                background: "var(--bg-secondary)",
                borderRadius: "6px",
                border: "1px solid var(--border-color)",
              }}
            >
              <Typography.Text
                strong
                style={{ display: "block", marginBottom: "8px" }}
              >
                Transcription:
              </Typography.Text>
              <Paragraph style={{ whiteSpace: "pre-wrap", margin: 0 }}>
                {currentQuestion.transcript}
              </Paragraph>
            </div>
          </div>
        )}
      </Card>

      <Card className={styles.gridCard} title="Navigation rapide">
        <QuestionGrid />
      </Card>
    </Layout>
  );
};
