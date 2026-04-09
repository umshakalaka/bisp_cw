import React, { useEffect, useState } from "react";
import { Image, Spin } from "antd";
import { AudioPlayer } from "./AudioPlayer";
import styles from "./QuestionMedia.module.css";

interface QuestionMediaProps {
  testType: "oral" | "ecrite";
  audioFile?: string;
  imageFile?: string;
  autoPlay?: boolean;
  onAutoPlayToggle?: () => void;
  questionNumber: number;
}

export const QuestionMedia: React.FC<QuestionMediaProps> = ({
  testType,
  audioFile,
  imageFile,
  autoPlay = false,
  onAutoPlayToggle,
  questionNumber,
}) => {
  const [imageLoading, setImageLoading] = useState(true);

  useEffect(() => {
    if (imageFile) {

      setImageLoading(true);
    }
  }, [imageFile]);

  useEffect(() => {
    if (autoPlay && testType === "oral" && audioFile) {
      const timer = setTimeout(() => {
        const audioElement = document.querySelector(
          `audio[src="/audio_files/${audioFile}"]`
        ) as HTMLAudioElement;
        if (audioElement) {
          audioElement.play().catch(() => {

          });
        }
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [autoPlay, testType, audioFile, questionNumber]);

  if (testType === "oral" && audioFile) {
    return (
      <div className={styles.audioSection}>
        <AudioPlayer
          src={`/audio_files/${audioFile}`}
          autoPlay={autoPlay}
          onAutoPlayToggle={onAutoPlayToggle}
        />
      </div>
    );
  }

  if (testType === "ecrite" && imageFile) {
    return (
      <div className={styles.imageSection}>
        <div className={styles.imageContainer}>
          {imageLoading && (
            <div className={styles.imageLoader}>
              <Spin size="large" />
            </div>
          )}
          <Image
            src={`/image_files/${imageFile}`}
            alt={`Question ${questionNumber}`}
            className={styles.image}
            style={{
              maxWidth: "100%",
              maxHeight: 400,
              objectFit: "contain",
              opacity: imageLoading ? 0 : 1,
              transition: "opacity 0.1s ease-in-out",
            }}
            onLoad={() => setImageLoading(false)}
            onError={() => setImageLoading(false)}
          />
        </div>
      </div>
    );
  }

  return null;
};
