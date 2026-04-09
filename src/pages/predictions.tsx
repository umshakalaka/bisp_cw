import React, { useState, useRef } from "react";
import Head from "next/head";
import { Card, Tabs, Tag, Collapse, Typography, Pagination, Empty } from "antd";
import { LineChartOutlined, InboxOutlined } from "@ant-design/icons";
import { useRouter } from "next/router";
import { Layout } from "@/shared/ui/Layout";
import predictionsDataRaw from "@/../public/predictions_fevrier_2026.json";

const { Title, Paragraph, Text } = Typography;
const { TabPane } = Tabs;
const { Panel } = Collapse;

interface PredictedQuestion {
  source: string;
  confidence: string;
  partie: number;
  fullText: string;
  highlightedText: string;
  topics?: string[];
  reasoning: string;
  repetitionCount?: number;
}

export default function Predictions() {
  const [activeTab, setActiveTab] = useState("tache2");
  const [tache2Page, setTache2Page] = useState(1);
  const [tache3Page, setTache3Page] = useState(1);
  const pageSize = 10;
  const router = useRouter();
  const tache2Ref = useRef<HTMLDivElement>(null);
  const tache3Ref = useRef<HTMLDivElement>(null);

  const predictionsData = predictionsDataRaw || {};
  const tache2Questions = predictionsData?.predictedQuestions?.tache2 || [];
  const tache3Questions = predictionsData?.predictedQuestions?.tache3 || [];
  const hasData = tache2Questions.length > 0 || tache3Questions.length > 0;

  const sortedTache2 = [...tache2Questions].sort(
    (a, b) => (b.repetitionCount || 0) - (a.repetitionCount || 0),
  );
  const sortedTache3 = [...tache3Questions].sort(
    (a, b) => (b.repetitionCount || 0) - (a.repetitionCount || 0),
  );

  const scrollToRef = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleHome = () => {
    router.push("/");
  };

  const renderQuestionCard = (question: PredictedQuestion, index: number) => (
    <Card
      key={index}
      style={{ marginBottom: 16 }}
      size="small"
      title={
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <Text strong style={{ fontSize: "clamp(14px, 2.5vw, 16px)" }}>
            Question #{index + 1}
          </Text>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Tag color={question.confidence === "high" ? "green" : "orange"}>
              {question.confidence} confidence
            </Tag>
            <Tag color="blue">Partie {question.partie}</Tag>
          </div>
        </div>
      }
    >
      <Paragraph style={{ fontSize: "clamp(14px, 2vw, 16px)" }}>
        {question.fullText}
      </Paragraph>
      <div
        style={{
          marginTop: 12,
          display: "flex",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <Text type="secondary" style={{ fontSize: "clamp(12px, 2vw, 14px)" }}>
          Topics:{" "}
        </Text>
        {question.topics?.map((topic: string, i: number) => (
          <Tag key={i} color="geekblue">
            {topic}
          </Tag>
        ))}
      </div>
      <div style={{ marginTop: 8 }}>
        <Text
          type="secondary"
          style={{
            fontSize: "clamp(12px, 2vw, 14px)",
            wordBreak: "break-word",
          }}
        >
          <strong>Source:</strong> {question.source}
        </Text>
        {question.repetitionCount && (
          <Tag color="red" style={{ marginLeft: 8, marginTop: 4 }}>
            Repeated {question.repetitionCount}x
          </Tag>
        )}
      </div>
      <Paragraph
        type="secondary"
        style={{
          marginTop: 8,
          marginBottom: 0,
          fontSize: "clamp(12px, 2vw, 14px)",
        }}
      >
        <strong>Reasoning:</strong> {question.reasoning}
      </Paragraph>
    </Card>
  );

  return (
    <Layout onHome={handleHome}>
      <Head>
        <title>TCF Canada Predictions - February 2026</title>
        <meta
          name="description"
          content="TCF Canada test predictions for February 2026"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div
        style={{
          padding: "clamp(12px, 3vw, 24px)",
          maxWidth: "1400px",
          margin: "0 auto",
          width: "100%",
        }}
      >
        <div style={{ marginBottom: "clamp(16px, 3vw, 24px)" }}>
          <Title level={2} style={{ fontSize: "clamp(20px, 4vw, 30px)" }}>
            TCF Canada EO Predictions
          </Title>
        </div>

        {predictionsData.methodology && (
          <Card
            style={{
              marginBottom: "clamp(16px, 3vw, 24px)",
              maxWidth: "800px",
            }}
          >
            <Title level={4} style={{ fontSize: "clamp(16px, 3vw, 20px)" }}>
              <LineChartOutlined /> Methodology
            </Title>
            <Paragraph style={{ fontSize: "clamp(13px, 2.5vw, 16px)" }}>
              {predictionsData.methodology.description ||
                "No description available"}
            </Paragraph>
            {predictionsData.methodology.factors &&
              predictionsData.methodology.factors.length > 0 && (
                <Collapse ghost>
                  <Panel header="View Factors" key="1">
                    <ul style={{ fontSize: "clamp(13px, 2.5vw, 16px)" }}>
                      {predictionsData.methodology.factors.map(
                        (factor, index) => (
                          <li key={index}>{factor}</li>
                        ),
                      )}
                    </ul>
                  </Panel>
                </Collapse>
              )}
          </Card>
        )}

        {!hasData ? (
          <Card
            style={{
              maxWidth: "800px",
              textAlign: "center",
              padding: "40px 20px",
            }}
          >
            <Empty
              image={
                <InboxOutlined style={{ fontSize: 64, color: "#bfbfbf" }} />
              }
              description={
                <div>
                  <Title level={4} style={{ color: "#595959" }}>
                    No Predictions Available
                  </Title>
                  <Paragraph type="secondary">
                    Prediction data is currently unavailable. Please check back
                    later.
                  </Paragraph>
                </div>
              }
            />
          </Card>
        ) : (
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            type="card"
            style={{
              fontSize: "clamp(13px, 2.5vw, 16px)",
              maxWidth: "800px",
            }}
          >
            <TabPane
              tab={`Tâche 2 (${predictionsData.predictedQuestions.tache2.length})`}
              key="tache2"
            >
              <div ref={tache2Ref}>
                <Card
                  style={{
                    maxWidth: "800px",
                    width: "100%",
                  }}
                >
                  <Title
                    level={4}
                    style={{ fontSize: "clamp(16px, 3vw, 20px)" }}
                  >
                    Predicted Tâche 2 Questions
                  </Title>
                  <Paragraph
                    type="secondary"
                    style={{ fontSize: "clamp(13px, 2.5vw, 16px)" }}
                  >
                    These questions are predicted to appear based on historical
                    patterns and repetition analysis.
                  </Paragraph>
                  {sortedTache2.length === 0 ? (
                    <Empty
                      description="No Tâche 2 predictions available"
                      style={{ padding: "40px 0" }}
                    />
                  ) : (
                    <>
                      {sortedTache2
                        .slice(
                          (tache2Page - 1) * pageSize,
                          tache2Page * pageSize,
                        )
                        .map((question, index) =>
                          renderQuestionCard(
                            question,
                            (tache2Page - 1) * pageSize + index,
                          ),
                        )}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          marginTop: 24,
                        }}
                      >
                        <Pagination
                          current={tache2Page}
                          total={sortedTache2.length}
                          pageSize={pageSize}
                          onChange={(page) => {
                            setTache2Page(page);
                            setTimeout(() => scrollToRef(tache2Ref), 100);
                          }}
                          showSizeChanger={false}
                          showTotal={(total, range) =>
                            `${range[0]}-${range[1]} of ${total} questions`
                          }
                          size={window.innerWidth < 640 ? "small" : "default"}
                          simple={window.innerWidth < 480}
                        />
                      </div>
                    </>
                  )}
                </Card>
              </div>
            </TabPane>

            <TabPane
              tab={`Tâche 3 (${predictionsData.predictedQuestions.tache3.length})`}
              key="tache3"
            >
              <div ref={tache3Ref}>
                <Card
                  style={{
                    maxWidth: "800px",
                    width: "100%",
                  }}
                >
                  <Title
                    level={4}
                    style={{ fontSize: "clamp(16px, 3vw, 20px)" }}
                  >
                    Predicted Tâche 3 Questions
                  </Title>
                  <Paragraph
                    type="secondary"
                    style={{ fontSize: "clamp(13px, 2.5vw, 16px)" }}
                  >
                    These questions are predicted to appear based on historical
                    patterns and repetition analysis.
                  </Paragraph>
                  {sortedTache3.length === 0 ? (
                    <Empty
                      description="No Tâche 3 predictions available"
                      style={{ padding: "40px 0" }}
                    />
                  ) : (
                    <>
                      {sortedTache3
                        .slice(
                          (tache3Page - 1) * pageSize,
                          tache3Page * pageSize,
                        )
                        .map((question, index) =>
                          renderQuestionCard(
                            question,
                            (tache3Page - 1) * pageSize + index,
                          ),
                        )}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          marginTop: 24,
                        }}
                      >
                        <Pagination
                          current={tache3Page}
                          total={sortedTache3.length}
                          pageSize={pageSize}
                          onChange={(page) => {
                            setTache3Page(page);
                            setTimeout(() => scrollToRef(tache3Ref), 100);
                          }}
                          showSizeChanger={false}
                          showTotal={(total, range) =>
                            `${range[0]}-${range[1]} of ${total} questions`
                          }
                          size={window.innerWidth < 640 ? "small" : "default"}
                          simple={window.innerWidth < 480}
                        />
                      </div>
                    </>
                  )}
                </Card>
              </div>
            </TabPane>
          </Tabs>
        )}
      </div>

      <style jsx global>{`
        /* Mobile First Approach */
        @media (max-width: 480px) {
          .ant-card-head-title {
            padding: 12px 0;
          }

          .ant-card-body {
            padding: 12px;
          }

          .ant-tabs-tab {
            padding: 8px 12px;
            font-size: 13px;
          }

          .ant-tag {
            font-size: 11px;
            padding: 0 6px;
          }
        }

        /* Tablet */
        @media (min-width: 481px) and (max-width: 768px) {
          .ant-card-head-title {
            padding: 14px 0;
          }

          .ant-card-body {
            padding: 16px;
          }

          .ant-tabs-tab {
            padding: 10px 16px;
            font-size: 14px;
          }
        }

        /* Laptop */
        @media (min-width: 769px) and (max-width: 1024px) {
          .ant-card-body {
            padding: 20px;
          }
        }

        /* Desktop */
        @media (min-width: 1025px) {
          .ant-card-body {
            padding: 24px;
          }
        }

        /* Ensure text wraps properly on all devices */
        .ant-typography {
          word-wrap: break-word;
          overflow-wrap: break-word;
        }

        /* Make tables responsive */
        .ant-table-wrapper {
          overflow-x: auto;
        }
      `}</style>
    </Layout>
  );
}
