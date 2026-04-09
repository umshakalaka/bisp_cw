import { useEffect } from "react";
import { useRouter } from "next/router";
import { useUnit } from "effector-react";
import { initPersistence } from "./persistence";
import {
  navigateToQuiz,
  navigateToResults,
  navigateToHome,
  navigateToCustomTests,
} from "./routing";
import {
  checkAuthValidityFx,
  $isAuthenticated,
  initialAuthCheckComplete,
} from "@/features/auth/model";

export const useAppInit = () => {
  const router = useRouter();
  const isAuthenticated = useUnit($isAuthenticated);

  useEffect(() => {
    initPersistence();

    if (isAuthenticated) {
      checkAuthValidityFx();
    } else {
      initialAuthCheckComplete();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const unsubQuiz = navigateToQuiz.watch(({ testType, testNumber }) => {
      const shortType = testType === "oral" ? "co" : "ce";
      router.push(`/quiz/${shortType}/${testNumber}`);
    });

    const unsubResults = navigateToResults.watch(() => {
      router.push("/results");
    });

    const unsubHome = navigateToHome.watch(() => {
      router.push("/");
    });

    const unsubCustomTests = navigateToCustomTests.watch(() => {
      router.push("/custom-tests");
    });

    return () => {
      unsubQuiz();
      unsubResults();
      unsubHome();
      unsubCustomTests();
    };
  }, [router]);
};
