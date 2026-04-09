import React, { useRef } from "react";
import { Button } from "antd";
import { SoundOutlined } from "@ant-design/icons";
import styles from "./AudioPlayer.module.css";

interface AudioPlayerProps {
  src: string;
  autoPlay: boolean;
  onAutoPlayToggle?: () => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  src,
  autoPlay,
  onAutoPlayToggle,
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);

  return (
    <div className={styles.container}>
      <audio ref={audioRef} src={src} controls className={styles.audio} />
      <Button
        type={autoPlay ? "primary" : "default"}
        icon={<SoundOutlined />}
        onClick={onAutoPlayToggle}
        className={styles.button}
      >
        Lecture auto (5s) {autoPlay ? "ON" : "OFF"}
      </Button>
    </div>
  );
};
