import React from "react";
import Head from "next/head";
import { ResultsView } from "@/features/results/ui/ResultsView";
import { useAuthGuard } from "@/shared/lib/useAuthGuard";
import { Spin } from "antd";

export default function ResultsPage() {
  const { isLoading } = useAuthGuard();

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
        <title>Résultats - TCF Canada</title>
      </Head>
      <ResultsView />
    </>
  );
}
