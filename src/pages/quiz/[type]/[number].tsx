import React, { useEffect } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { useUnit } from "effector-react";
import { QuizInterface } from "@/features/quiz-session/ui/QuizInterface";
import {
  testTypeSelected,
  testNumberSelected,
  loadTestDataFx,
  customTestLoaded,
} from "@/features/quiz-session/model";
import { $customTests } from "@/features/custom-tests/model";
import { useAuthGuard } from "@/shared/lib/useAuthGuard";
import { Spin } from "antd";

export default function QuizPage() {
  const router = useRouter();
  const { type, number } = router.query;
  const { isAuthenticated, isLoading } = useAuthGuard();
  const [customTests, onTypeSelect, onNumberSelect, loadTest, loadCustomTest] =
    useUnit([
      $customTests,
      testTypeSelected,
      testNumberSelected,
      loadTestDataFx,
      customTestLoaded,
    ]);

  useEffect(() => {
    if (isAuthenticated && type && number) {

      if (type === "custom") {
        const customTest = customTests.find((t) => t.id === number);
        if (customTest) {

          loadCustomTest(customTest);
        } else {
          router.push("/custom-tests");
        }
      } else {

        const testType = type === "co" ? "oral" : "ecrite";
        const testNumber = String(number);

        onTypeSelect(testType);
        onNumberSelect(testNumber);
        loadTest({ testType, testNumber });
      }
    }
  }, [
    type,
    number,
    customTests,
    onTypeSelect,
    onNumberSelect,
    loadTest,
    loadCustomTest,
    isAuthenticated,
    router,
  ]);

  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          gap: "16px",
        }}
      >
        <Spin size="large" />
        <p style={{ color: "#666" }}>Vérification de l&apos;accès...</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Quiz - TCF Canada</title>
      </Head>
      <QuizInterface />
    </>
  );
}
