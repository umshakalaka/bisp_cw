import { useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { trackPageVisit } from "@/lib/analytics";
import { useUnit } from "effector-react";
import {
  $isAuthenticated,
  $initialAuthCheckComplete,
} from "@/features/auth/model";

export const usePageTracking = () => {
  const router = useRouter();
  const [isAuthenticated, authCheckComplete] = useUnit([
    $isAuthenticated,
    $initialAuthCheckComplete,
  ]);
  const previousPathRef = useRef<string>("");

  useEffect(() => {

    if (!authCheckComplete) {
      return;
    }

    if (router.isReady && previousPathRef.current === "") {
      trackPageVisit(router.asPath, {
        isAuthenticated,
      });
      previousPathRef.current = router.asPath;
    }

    const handleRouteChange = (url: string) => {
      if (previousPathRef.current !== url) {
        trackPageVisit(url, {
          isAuthenticated,
        });
        previousPathRef.current = url;
      }
    };

    router.events.on("routeChangeComplete", handleRouteChange);

    return () => {
      router.events.off("routeChangeComplete", handleRouteChange);
    };
  }, [
    router.asPath,
    router.events,
    router.isReady,
    isAuthenticated,
    authCheckComplete,
  ]);
};
