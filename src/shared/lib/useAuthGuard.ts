import { useEffect } from "react";
import { useRouter } from "next/router";
import { useUnit } from "effector-react";
import { routeAttempted, routeBlocked } from "@/app/middleware";
import { $isAuthenticated } from "@/features/auth/model";

export const useAuthGuard = () => {
  const router = useRouter();
  const isAuthenticated = useUnit($isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/");
    } else {
      routeAttempted(router.pathname);
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    const unsubscribe = routeBlocked.watch(() => {
      router.push("/");
    });

    return unsubscribe;
  }, [router]);

  return { isAuthenticated, isLoading: !isAuthenticated };
};
