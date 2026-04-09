import React, { useState, useEffect } from "react";
import { useUnit } from "effector-react";
import { motion } from "framer-motion";
import {
  Card,
  Button,
  Typography,
  Radio,
  Empty,
  Input,
  Tooltip,
  Space,
  App,
} from "antd";
import {
  PlayCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  ClockCircleOutlined,
  QuestionCircleOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/router";
import {
  $filteredCustomTests,
  $customTestFilter,
  customTestFilterChanged,
  customTestDeleted,
  customTestRenamed,
  customTestShuffled,
  questionRemoved,
} from "@/features/custom-tests/model";
import { $testType } from "@/features/quiz-session/model";
import { Layout } from "@/shared/ui/Layout";
import type { CustomTest } from "@/types/quiz";
import styles from "./CustomTestsPage.module.css";

const { Title, Paragraph, Text } = Typography;

export const CustomTestsPage: React.FC = () => {
  const { message, modal } = App.useApp();
  const router = useRouter();
  const [
    tests,
    filter,
    testType,
    onFilterChange,
    onTestDelete,
    onTestRename,
    onTestShuffle,
    onQuestionRemove,
  ] = useUnit([
    $filteredCustomTests,
    $customTestFilter,
    $testType,
    customTestFilterChanged,
    customTestDeleted,
    customTestRenamed,
    customTestShuffled,
    questionRemoved,
  ]);

  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [shufflingTestId, setShufflingTestId] = useState<string | null>(null);

  useEffect(() => {
    if (testType && (testType === "oral" || testType === "ecrite")) {
      onFilterChange(testType);
    }
  }, []);

  const handleStartCustomTest = (testId: string) => {
    router.push(`/quiz/custom/${testId}`);
  };

  const handleDeleteTest = (test: CustomTest) => {
    modal.confirm({
      title: "Supprimer le test personnalisé",
      content: `Êtes-vous sûr de vouloir supprimer "${test.name}" avec ${test.questions.length} question(s) ?`,
      okText: "Supprimer",
      okType: "danger",
      cancelText: "Annuler",
      centered: true,
      onOk: () => {
        onTestDelete(test.id);
        message.success("Test personnalisé supprimé");
      },
    });
  };

  const handleRenameTest = (test: CustomTest) => {
    setEditingTestId(test.id);
    setEditingName(test.name);
  };

  const handleSaveRename = () => {
    if (editingTestId && editingName.trim()) {
      onTestRename({ testId: editingTestId, name: editingName.trim() });
      setEditingTestId(null);
      setEditingName("");
      message.success("Test renommé");
    }
  };

  const handleShuffleTest = (test: CustomTest) => {
    setShufflingTestId(test.id);
    onTestShuffle(test.id);
    message.success("Questions mélangées");

    setTimeout(() => {
      setShufflingTestId(null);
    }, 600);
  };

  const handleCancelRename = () => {
    setEditingTestId(null);
    setEditingName("");
  };

  const handleRemoveQuestion = (
    test: CustomTest,
    questionNumber: number,
    testNumber: string
  ) => {
    modal.confirm({
      title: "Retirer la question",
      content:
        "Êtes-vous sûr de vouloir retirer cette question du test personnalisé ?",
      okText: "Retirer",
      okType: "danger",
      cancelText: "Annuler",
      centered: true,
      onOk: () => {
        onQuestionRemove({
          testId: test.id,
          questionNumber,
          testNumber,
        });
        message.success("Question retirée");
      },
    });
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const handleHome = () => {
    router.push("/");
  };

  return (
    <Layout title="Tests Personnalisés" centered onHome={handleHome}>
      <div className={styles.container}>
        <div className={styles.header}>
          <Title level={2}>Mes Tests Personnalisés</Title>
          <Paragraph type="secondary">
            Gérez vos tests personnalisés avec les questions que vous avez
            sauvegardées
          </Paragraph>
        </div>

        <div className={styles.filterSection}>
          <Radio.Group
            value={filter}
            onChange={(e) => onFilterChange(e.target.value)}
            className={styles.radioGroup}
          >
            <Radio.Button value="oral" className={styles.radioButton}>
              Compréhension Orale
            </Radio.Button>
            <Radio.Button value="ecrite" className={styles.radioButton}>
              Compréhension Écrite
            </Radio.Button>
          </Radio.Group>
        </div>

        {tests.length === 0 ? (
          <Card className={styles.emptyCard}>
            <Empty
              className={styles.emptyState}
              image={<QuestionCircleOutlined className={styles.emptyIcon} />}
              description={
                <div>
                  <Title level={4}>
                    Aucun test personnalisé{" "}
                    {filter !== "all" && `de type ${filter}`}
                  </Title>
                  <Paragraph type="secondary" style={{ fontSize: "15px" }}>
                    Commencez à sauvegarder des questions depuis les tests réels
                    pour créer vos propres tests personnalisés
                  </Paragraph>
                </div>
              }
            >
              <Button
                type="primary"
                size="large"
                onClick={() => router.push("/")}
              >
                Aller aux tests
              </Button>
            </Empty>
          </Card>
        ) : (
          <div className={styles.testGrid}>
            {tests.map((test) => (
              <motion.div
                key={test.id}
                animate={{
                  opacity: shufflingTestId === test.id ? [1, 0.3, 1] : 1,
                }}
                transition={{
                  duration: 0.5,
                  ease: "easeIn",
                }}
              >
                <Card className={styles.testCard}>
                  <div className={styles.testCardHeader}>
                    {editingTestId === test.id ? (
                      <Space.Compact style={{ width: "100%" }}>
                        <Input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onPressEnter={handleSaveRename}
                          placeholder="Nom du test"
                          autoFocus
                        />
                        <Button type="primary" onClick={handleSaveRename}>
                          ✓
                        </Button>
                        <Button onClick={handleCancelRename}>×</Button>
                      </Space.Compact>
                    ) : (
                      <>
                        <div className={styles.titleSection}>
                          <h3 className={styles.testCardTitle}>{test.name}</h3>
                        </div>
                        <div className={styles.testCardActions}>
                          <Tooltip title="Renommer">
                            <Button
                              icon={<EditOutlined />}
                              size="middle"
                              type="text"
                              onClick={() => handleRenameTest(test)}
                            />
                          </Tooltip>
                          <Tooltip title="Mélanger">
                            <Button
                              icon={<SwapOutlined />}
                              size="middle"
                              type="text"
                              onClick={() => handleShuffleTest(test)}
                              disabled={test.questions.length < 2}
                            />
                          </Tooltip>
                          <Tooltip title="Supprimer">
                            <Button
                              icon={<DeleteOutlined />}
                              size="middle"
                              type="text"
                              danger
                              onClick={() => handleDeleteTest(test)}
                            />
                          </Tooltip>
                        </div>
                      </>
                    )}
                  </div>

                  <div className={styles.testCardMeta}>
                    <div className={styles.metaRow}>
                      <div className={styles.metaItem}>
                        <QuestionCircleOutlined className={styles.metaIcon} />
                        <Text strong>{test.questions.length} questions</Text>
                      </div>
                      <div className={styles.metaItem}>
                        <ClockCircleOutlined className={styles.metaIcon} />
                        <Text type="secondary">
                          {formatDate(test.updatedAt)}
                        </Text>
                      </div>
                    </div>
                  </div>

                  <div className={styles.questionsSection}>
                    <Text type="secondary" className={styles.sectionLabel}>
                      Questions sauvegardées
                    </Text>
                    <div className={styles.questionsList}>
                      {test.questions.map((q) => (
                        <div
                          key={`${q.testNumber}-${q.questionNumber}`}
                          className={styles.questionItem}
                        >
                          <div className={styles.questionInfo}>
                            <div className={styles.questionNumber}>
                              Q{q.questionNumber}
                            </div>
                            <div className={styles.questionDetails}>
                              <Text className={styles.questionSource}>
                                Test {q.testNumber}
                              </Text>
                              <Text
                                type="secondary"
                                className={styles.questionText}
                              >
                                {q.questionData?.questionText
                                  ? q.questionData.questionText.substring(
                                      0,
                                      60
                                    ) +
                                    (q.questionData.questionText.length > 60
                                      ? "..."
                                      : "")
                                  : "Aucun texte disponible"}
                              </Text>
                            </div>
                          </div>
                          <Tooltip title="Retirer">
                            <Button
                              icon={<DeleteOutlined />}
                              size="small"
                              type="text"
                              danger
                              className={styles.deleteQuestionBtn}
                              onClick={() =>
                                handleRemoveQuestion(
                                  test,
                                  q.questionNumber,
                                  q.testNumber
                                )
                              }
                            />
                          </Tooltip>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={styles.testCardFooter}>
                    <Button
                      type="primary"
                      icon={<PlayCircleOutlined />}
                      block
                      onClick={() => handleStartCustomTest(test.id)}
                      disabled={test.questions.length === 0}
                    >
                      Commencer le test
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};
