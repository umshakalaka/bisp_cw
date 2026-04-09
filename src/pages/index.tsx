import React from "react";
import Head from "next/head";
import { useUnit } from "effector-react";
import { $isAuthenticated } from "@/features/auth/model";
import { LoginForm } from "@/features/auth/ui/LoginForm";
import { TestSelector } from "@/features/quiz-session/ui/TestSelector";

export default function Home() {
  const [isAuthenticated] = useUnit([$isAuthenticated]);

  return (
    <>
      <Head>
        <title>TCF Canada Quiz</title>
        <meta name="description" content="TCF Canada quiz application" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main>{isAuthenticated ? <TestSelector /> : <LoginForm />}</main>
    </>
  );
}
