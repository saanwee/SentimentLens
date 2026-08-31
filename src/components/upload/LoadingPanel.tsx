import { UPLOAD_STAGE_NAMES } from "@/lib/sentimentData";
import styles from "./LoadingPanel.module.css";

interface LoadingPanelProps {
  fileName: string;
  stage: number;
}

export function LoadingPanel({ fileName, stage }: LoadingPanelProps) {
  // `stage` now holds at the last index while real analysis is in flight
  // (see UploadScreen), so progress is based on stages actually *done*
  // (i < stage), not stages started — it settles just short of 100% rather
  // than claiming completion before the redirect actually happens.
  const progress = Math.round((Math.min(stage, UPLOAD_STAGE_NAMES.length) / UPLOAD_STAGE_NAMES.length) * 100);

  return (
    <div className={styles.panel}>
      <div className={styles.eyebrow}>Analysing</div>
      <div className={styles.fileName}>{fileName}</div>

      <div className={styles.stageList}>
        {UPLOAD_STAGE_NAMES.map((name, i) => {
          const done = i < stage;
          const active = i === stage;
          const status = done ? "done" : active ? "running" : "queued";
          const dotClass = [styles.dot, done ? styles.done : "", active ? styles.active : ""].filter(Boolean).join(" ");
          const labelClass = [styles.stageLabel, done ? styles.done : "", active ? styles.active : ""]
            .filter(Boolean)
            .join(" ");
          return (
            <div key={name} className={styles.stageRow}>
              <div className={dotClass} />
              <div className={labelClass}>{name}</div>
              <div className={styles.stageStatus}>{status}</div>
            </div>
          );
        })}
      </div>

      <div className={styles.progressTrack}>
        <div className={styles.progressBar} style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
