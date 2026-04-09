import React, { ReactNode, useEffect, useState, useCallback } from "react";
import { Button, Tag, Badge, Drawer, Typography } from "antd";
import {
  HomeOutlined,
  SoundOutlined,
  BulbOutlined,
  BulbFilled,
  BookOutlined,
  FireOutlined,
  MenuOutlined,
} from "@ant-design/icons";

const { Text } = Typography;
import { useRouter } from "next/router";
import { useUnit } from "effector-react";
import { $isDarkMode, themeToggled } from "@/shared/model/theme";
import {
  $hasRecentSave,
  recentSaveDismissed,
} from "@/features/custom-tests/model";
import {
  $showPredictionsHighlight,
  predictionsVisited,
} from "@/shared/model/predictions";
import styles from "./Layout.module.css";

interface LayoutProps {
  children: ReactNode;
  title?: string;
  testType?: "oral" | "ecrite" | null;
  testNumber?: number | string | null;
  showAutoPlay?: boolean;
  autoPlay?: boolean;
  onAutoPlayToggle?: () => void;
  onHome?: () => void;
  subtitle?: string;
  centered?: boolean;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  testType,
  testNumber,
  showAutoPlay = false,
  autoPlay = false,
  onAutoPlayToggle,
  onHome,
  subtitle,
  centered = false,
}) => {
  const [isDarkMode, toggleTheme] = useUnit([$isDarkMode, themeToggled]);
  const [hasRecentSave, dismissRecentSave] = useUnit([
    $hasRecentSave,
    recentSaveDismissed,
  ]);
  const [showPredictionsHighlight, markPredictionsVisited] = useUnit([
    $showPredictionsHighlight,
    predictionsVisited,
  ]);
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);

  const toggleDrawer = useCallback(() => {
    setDrawerVisible((prev) => !prev);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerVisible(false);
  }, []);

  useEffect(() => {
    if (hasRecentSave) {
      const dismissTimer = setTimeout(() => {
        dismissRecentSave();
      }, 10000);

      return () => {
        clearTimeout(dismissTimer);
      };
    }
  }, [hasRecentSave, dismissRecentSave]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Button
          icon={<MenuOutlined />}
          onClick={toggleDrawer}
          className={styles.hamburgerButton}
          type="text"
        />
        <div className={styles.headerRight}>
          {showAutoPlay && onAutoPlayToggle && (
            <Button
              icon={<SoundOutlined />}
              onClick={onAutoPlayToggle}
              type={autoPlay ? "primary" : "default"}
            >
              Auto
            </Button>
          )}
          <Button icon={<HomeOutlined />} onClick={onHome}>
            Accueil
          </Button>
          <Badge dot={hasRecentSave} offset={[-5, 5]}>
            <Button
              icon={<BookOutlined />}
              onClick={() => {
                router.push("/custom-tests");
                dismissRecentSave();
              }}
              className={hasRecentSave ? styles.pulseButton : ""}
              type={hasRecentSave ? "primary" : "default"}
            >
              Tests Perso
            </Button>
          </Badge>
          <Badge dot={showPredictionsHighlight} offset={[-5, 5]}>
            <Button
              icon={<FireOutlined />}
              onClick={() => {
                router.push("/predictions");
                markPredictionsVisited();
              }}
              className={showPredictionsHighlight ? styles.rgbButton : ""}
              type={router.pathname === "/predictions" ? "primary" : "default"}
            >
              Prédictions
            </Button>
          </Badge>
          <Button
            icon={isDarkMode ? <BulbFilled /> : <BulbOutlined />}
            onClick={() => toggleTheme()}
            type={isDarkMode ? "primary" : "default"}
          ></Button>
        </div>
        <div className={styles.headerLeft}>
          {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
          {testType && testNumber && (
            <Tag color="blue">
              {testType === "oral" ? "Oral" : "Écrite"} - Test {testNumber}
            </Tag>
          )}
        </div>
      </div>

      <Drawer
        title={null}
        placement="left"
        onClose={closeDrawer}
        open={drawerVisible}
        width={280}
        closeIcon={null}
        className={styles.menuDrawer}
      >
        <div className={styles.drawerContent}>
          <div className={styles.drawerHeader}>
            <Text strong style={{ fontSize: "16px" }}>
              Menu
            </Text>
            <Button
              type="text"
              onClick={closeDrawer}
              icon={<MenuOutlined />}
              className={styles.closeButton}
            />
          </div>

          {}
          {showAutoPlay && onAutoPlayToggle && (
            <div className={styles.section}>
              <Text type="secondary" className={styles.sectionLabel}>
                Contrôles
              </Text>
              <Button
                icon={<SoundOutlined />}
                onClick={() => {
                  onAutoPlayToggle();
                  closeDrawer();
                }}
                type={autoPlay ? "primary" : "default"}
                size="middle"
                block
                className={styles.menuButton}
              >
                <span className={styles.buttonContent}>
                  <span>Lecture Auto</span>
                  <span className={styles.buttonStatus}>
                    {autoPlay ? "Activé" : "Désactivé"}
                  </span>
                </span>
              </Button>
            </div>
          )}

          {}
          <div className={styles.section}>
            <Text type="secondary" className={styles.sectionLabel}>
              Navigation
            </Text>
            <div className={styles.buttonGroup}>
              <Button
                icon={<HomeOutlined />}
                onClick={() => {
                  onHome?.();
                  closeDrawer();
                }}
                size="middle"
                block
                className={styles.menuButton}
              >
                Accueil
              </Button>
              <div className={styles.badgeWrapper}>
                <Badge dot={hasRecentSave} offset={[-5, 5]}>
                  <Button
                    icon={<BookOutlined />}
                    onClick={() => {
                      router.push("/custom-tests");
                      dismissRecentSave();
                      closeDrawer();
                    }}
                    className={`${styles.menuButton} ${hasRecentSave ? styles.pulseButton : ""}`}
                    type={hasRecentSave ? "primary" : "default"}
                    size="middle"
                    block
                  >
                    <span className={styles.buttonContent}>
                      <span>Tests Perso</span>
                      {hasRecentSave && (
                        <span className={styles.buttonBadge}>Nouveau</span>
                      )}
                    </span>
                  </Button>
                </Badge>
              </div>
              <div className={styles.badgeWrapper}>
                <Badge dot={showPredictionsHighlight} offset={[-5, 5]}>
                  <Button
                    icon={<FireOutlined />}
                    onClick={() => {
                      router.push("/predictions");
                      markPredictionsVisited();
                      closeDrawer();
                    }}
                    className={`${styles.menuButton} ${showPredictionsHighlight ? styles.rgbButton : ""}`}
                    type={
                      router.pathname === "/predictions" ? "primary" : "default"
                    }
                    size="middle"
                    block
                  >
                    <span className={styles.buttonContent}>
                      <span>Prédictions</span>
                      {showPredictionsHighlight && (
                        <span className={styles.buttonBadge}>Nouveau</span>
                      )}
                    </span>
                  </Button>
                </Badge>
              </div>
            </div>
          </div>

          {}
          <div className={styles.section}>
            <Text type="secondary" className={styles.sectionLabel}>
              Paramètres
            </Text>
            <Button
              icon={isDarkMode ? <BulbFilled /> : <BulbOutlined />}
              onClick={() => {
                toggleTheme();
                closeDrawer();
              }}
              type={isDarkMode ? "primary" : "default"}
              size="middle"
              block
              className={styles.menuButton}
            >
              <span className={styles.buttonContent}>
                <span>{isDarkMode ? "Mode Clair" : "Mode Sombre"}</span>
              </span>
            </Button>
          </div>

          {}
          {testType && testNumber && (
            <div className={styles.currentTest}>
              <Tag color="blue" style={{ marginTop: "6px" }}>
                {testType === "oral" ? "Oral" : "Écrite"} - Test {testNumber}
              </Tag>
            </div>
          )}
        </div>
      </Drawer>

      <div
        className={centered ? styles.mainContentCentered : styles.mainContent}
      >
        {children}
      </div>
    </div>
  );
};
