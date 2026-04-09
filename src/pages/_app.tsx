import "@/styles/globals.css";
import "antd/dist/reset.css";
import type { AppProps } from "next/app";
import { ConfigProvider, Spin, theme, App as AntdApp } from "antd";
import frFR from "antd/locale/fr_FR";
import { useAppInit } from "@/app/init";
import { useUnit } from "effector-react";
import { $initialAuthCheckComplete } from "@/features/auth/model";
import { $isDarkMode } from "@/shared/model/theme";
import { Nunito } from "next/font/google";
import Script from "next/script";
import { usePageTracking } from "@/shared/lib/usePageTracking";
import { useRouter } from "next/router";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });

export default function App({ Component, pageProps }: AppProps) {
  useAppInit();
  usePageTracking();
  const [initialCheckComplete, isDarkMode] = useUnit([
    $initialAuthCheckComplete,
    $isDarkMode,
  ]);
  const router = useRouter();
  const [isPageLoading, setIsPageLoading] = useState(false);

  useEffect(() => {
    const handleStart = () => setIsPageLoading(true);
    const handleComplete = () => setIsPageLoading(false);

    router.events.on("routeChangeStart", handleStart);
    router.events.on("routeChangeComplete", handleComplete);
    router.events.on("routeChangeError", handleComplete);

    return () => {
      router.events.off("routeChangeStart", handleStart);
      router.events.off("routeChangeComplete", handleComplete);
      router.events.off("routeChangeError", handleComplete);
    };
  }, [router]);

  const themeConfig = {
    algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
  };

  if (!initialCheckComplete) {
    return (
      <ConfigProvider locale={frFR} theme={themeConfig}>
        <AntdApp>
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
            <p style={{ color: "#666" }}>
              Vérification de l&apos;authentification...
            </p>
          </div>
        </AntdApp>
      </ConfigProvider>
    );
  }

  return (
    <>
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=G-R3X3NHP7VE"
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){window.dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-R3X3NHP7VE', {
            page_path: window.location.pathname,
          });
        `}
      </Script>
      <ConfigProvider locale={frFR} theme={themeConfig}>
        <AntdApp
          message={{
            top: window.innerHeight - 80,
            styles: {
              root: {
                position: "absolute",
                right: 40,
              },
            },
          }}
        >
          <div className={nunito.className}>
            {" "}
            {isPageLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: isDarkMode
                    ? "rgba(0, 0, 0, 0.8)"
                    : "rgba(255, 255, 255, 0.8)",
                  zIndex: 9999,
                  gap: "16px",
                  backdropFilter: "blur(4px)",
                }}
              >
                <Spin size="large" />
                <p style={{ color: isDarkMode ? "#fff" : "#666" }}>
                  Chargement...
                </p>
              </motion.div>
            )}{" "}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={router.route}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.12,
                  ease: [0.2, 0, 0.2, 1],
                }}
                style={{ width: "100%" }}
              >
                <Component {...pageProps} />
              </motion.div>
            </AnimatePresence>
          </div>
        </AntdApp>
      </ConfigProvider>
    </>
  );
}
