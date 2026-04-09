import React, { useRef } from "react";
import { useUnit } from "effector-react";
import { Card, Input, Button, Typography, Space, Alert } from "antd";
import type { InputRef } from "antd";
import { LockOutlined } from "@ant-design/icons";
import {
  userLoginAttempted,
  $authError,
  $isAuthPending,
} from "@/features/auth/model";
import styles from "./LoginForm.module.css";

const { Title, Paragraph } = Typography;

const CodeInput: React.FC<{
  index: number;
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  inputRef: (el: InputRef | null) => void;
}> = ({ value, onChange, onKeyDown, inputRef }) => (
  <Input
    ref={inputRef}
    className={styles.codeInput}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    onKeyDown={onKeyDown}
    maxLength={1}
    inputMode="numeric"
    pattern="[0-9]*"
    size="large"
  />
);

export const LoginForm: React.FC = () => {
  const [onLogin, error, isPending] = useUnit([
    userLoginAttempted,
    $authError,
    $isAuthPending,
  ]);

  const [code, setCode] = React.useState(["", "", "", "", "", ""]);
  const inputRefs = useRef<(InputRef | null)[]>([]);

  React.useEffect(() => {

    inputRefs.current[0]?.focus();
  }, []);

  const handleInputChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value.slice(-1);
    setCode(newCode);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (
      newCode.every((digit) => digit !== "") &&
      newCode.join("").length === 6
    ) {
      onLogin(newCode.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    const newCode = pastedData
      .split("")
      .concat(Array(6 - pastedData.length).fill(""));
    setCode(newCode.slice(0, 6));

    if (pastedData.length === 6) {
      onLogin(pastedData);
    } else if (pastedData.length > 0) {
      inputRefs.current[Math.min(pastedData.length, 5)]?.focus();
    }
  };

  const handleSubmit = () => {
    const codeStr = code.join("");
    if (codeStr.length === 6) {
      onLogin(codeStr);
    }
  };

  return (
    <div className={styles.container}>
      <Card className={styles.card}>
        <Space
          vertical
          size="large"
          style={{ width: "100%", textAlign: "center" }}
        >
          <LockOutlined style={{ fontSize: 48, color: "#1890ff" }} />
          <Title level={2}>TCF Canada</Title>
          <Paragraph type="secondary">Entrez votre code à 6 chiffres</Paragraph>

          <div className={styles.codeInputs} onPaste={handlePaste}>
            {code.map((digit, index) => (
              <CodeInput
                key={index}
                index={index}
                value={digit}
                onChange={(value) => handleInputChange(index, value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                inputRef={(el) => (inputRefs.current[index] = el)}
              />
            ))}
          </div>

          {error && <Alert message={error} type="error" showIcon />}

          <Button
            type="primary"
            size="large"
            loading={isPending}
            onClick={handleSubmit}
            disabled={code.some((digit) => digit === "")}
            icon={<LockOutlined />}
            block
          >
            Connexion
          </Button>
        </Space>
      </Card>

      <div className={styles.helpSection}>
        <Paragraph type="secondary" className={styles.helpText}>
          Avez-vous rencontré des problèmes ?{" "}
          <a
            href="https://t.me/umarname"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.telegramLink}
          >
            Contactez-nous
          </a>
        </Paragraph>
      </div>
    </div>
  );
};
