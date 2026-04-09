import React, { useEffect, useState } from "react";
import { useUnit } from "effector-react";
import { Card, Select, Button, Typography, Radio, Switch } from "antd";
import {
  PlayCircleOutlined,
  FileTextOutlined,
  BookOutlined,
  FilterOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/router";
import {
  $testType,
  $selectedTestNumber,
  $hideRepeated,
  testTypeSelected,
  testNumberSelected,
  testStartRequested,
  hideRepeatedToggled,
} from "@/features/quiz-session/model";
import { $customTests } from "@/features/custom-tests/model";
import { Layout } from "@/shared/ui/Layout";
import styles from "./TestSelector.module.css";

const getTestNumbers = (): string[] =>
  Array.from({ length: 40 }, (_, i) => String(i + 1));

interface TestStats {
  total: number;
  unique: number;
}
interface TestTypeStats {
  totalQuestions: number;
  uniqueQuestions: number;
  byTest: Record<string, TestStats>;
}
interface QuizStats {
  oral: TestTypeStats;
  ecrite: TestTypeStats;
}

const { Title, Paragraph } = Typography;
const { Option } = Select;

export const TestSelector: React.FC = () => {
  const router = useRouter();
  const [
    testType,
    selectedNumber,
    hideRepeated,
    customTests,
    onTypeSelect,
    onNumberSelect,
    onStartTest,
    onToggleHideRepeated,
  ] = useUnit([
    $testType,
    $selectedTestNumber,
    $hideRepeated,
    $customTests,
    testTypeSelected,
    testNumberSelected,
    testStartRequested,
    hideRepeatedToggled,
  ]);

  const [quizStats, setQuizStats] = useState<QuizStats | null>(null);

  useEffect(() => {
    fetch("/quiz-stats.json")
      .then((r) => r.json())
      .then(setQuizStats)
      .catch(() => {});
  }, []);

  useEffect(() => {
    testNumberSelected("1");
  }, []);

  const testNumbers = getTestNumbers();
  const testStats = quizStats?.[testType]?.byTest?.[selectedNumber];

  return (
    <Layout title="Tests TCF Canada" centered>
      <div className={styles.container}>
        <Card className={styles.card}>
          <div className={styles.titleSection}>
            <Title level={2}>Tests de Compréhension</Title>
            <Paragraph type="secondary">
              Choisissez un type de test et un numéro pour commencer
            </Paragraph>
          </div>

          <div className={styles.testTypeSection}>
            <label className={styles.label}>Type de test:</label>
            <Radio.Group
              value={testType}
              onChange={(e) =>
                onTypeSelect(e.target.value as "oral" | "ecrite")
              }
              className={styles.radioGroup}
            >
              <Radio.Button value="oral" className={styles.radioCard}>
                <div className={styles.radioContent}>
                  <PlayCircleOutlined className={styles.radioIcon} />
                  <div>
                    <div className={styles.radioTitle}>Compréhension Orale</div>
                    <div className={styles.radioSubtext}>
                      40 tests disponibles
                    </div>
                  </div>
                </div>
              </Radio.Button>
              <Radio.Button value="ecrite" className={styles.radioCard}>
                <div className={styles.radioContent}>
                  <FileTextOutlined className={styles.radioIcon} />
                  <div>
                    <div className={styles.radioTitle}>
                      Compréhension Écrite
                    </div>
                    <div className={styles.radioSubtext}>
                      40 tests disponibles
                    </div>
                  </div>
                </div>
              </Radio.Button>
            </Radio.Group>
          </div>

          <div className={styles.selector}>
            <label className={styles.label}>Choisir un test:</label>
            <Select
              size="large"
              value={selectedNumber}
              onChange={onNumberSelect}
              style={{ width: "100%" }}
            >
              {testNumbers.map((num: string) => (
                <Option key={num} value={num}>
                  Test {num}
                </Option>
              ))}
            </Select>
          </div>

          <div className={styles.toggleRow}>
            <FilterOutlined className={styles.toggleIcon} />
            <label className={styles.toggleLabel}>
              Masquer les questions répétées
            </label>
            <Switch
              checked={hideRepeated}
              onChange={onToggleHideRepeated}
              size="small"
            />
          </div>

          {testStats && (
            <div className={styles.statsRow}>
              <span className={styles.statItem}>
                <strong>{testStats.total}</strong> dans ce test
              </span>
              <span className={styles.statDivider}>•</span>
              <span className={styles.statItem}>
                <strong>{testStats.unique}</strong> sans répétition
              </span>
            </div>
          )}

          {quizStats &&
            (() => {
              const typeStats = quizStats[testType];
              return (
                <div className={styles.globalStatsRow}>
                  <span className={styles.globalStatItem}>
                    <strong>{typeStats.totalQuestions.toLocaleString()}</strong>{" "}
                    questions au total dans tous les tests
                  </span>
                  <span className={styles.statDivider}>•</span>
                  <span className={styles.globalStatItem}>
                    <strong>
                      {typeStats.uniqueQuestions.toLocaleString()}
                    </strong>{" "}
                    uniques
                  </span>
                </div>
              );
            })()}

          <Button
            type="primary"
            size="large"
            block
            icon={<PlayCircleOutlined />}
            onClick={() => onStartTest()}
          >
            Commencer le test
          </Button>

          <Button
            size="large"
            block
            icon={<BookOutlined />}
            onClick={() => router.push("/custom-tests")}
            style={{ marginTop: "12px" }}
          >
            Mes Tests Personnalisés
            {customTests.length > 0 && ` (${customTests.length})`}
          </Button>
        </Card>

        <div className={styles.helpSection}>
          <Paragraph type="secondary" className={styles.helpText}>
            Avez-vous rencontré des problèmes ?{" "}
            <a
              href="https://t.me/umarname"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.telegramLink}
            >
              Contactez-nous
            </a>
          </Paragraph>
        </div>
      </div>
    </Layout>
  );
};
