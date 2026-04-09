import React from "react";
import Head from "next/head";
import { CustomTestsPage } from "@/features/custom-tests/ui/CustomTestsPage";
import { useAuthGuard } from "@/shared/lib/useAuthGuard";
import { Spin } from "antd";

export default function CustomTests() {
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
        <title>Tests Personnalisés - TCF Canada</title>
      </Head>
      <CustomTestsPage />
    </>
  );
}
