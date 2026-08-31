import styles from "./DetectionStrip.module.css";

interface DetectionStripProps {
  formatLabel: string;
  rolesLine: string;
  languageLine: string;
  sentenceCount: number;
  onToggleRoles: () => void;
}

export function DetectionStrip({ formatLabel, rolesLine, languageLine, sentenceCount, onToggleRoles }: DetectionStripProps) {
  return (
    <div className={styles.strip}>
      <div className={styles.item}>
        <span className={styles.label}>Format</span>
        <span className={styles.value}>{formatLabel}</span>
      </div>
      <div className={styles.divider} />
      <div className={styles.item}>
        <span className={styles.label}>Participants</span>
        <span className={styles.value}>{rolesLine}</span>
        <button type="button" className={styles.changeLink} onClick={onToggleRoles}>
          change
        </button>
      </div>
      <div className={styles.divider} />
      <div className={styles.item}>
        <span className={styles.label}>Language</span>
        <span className={styles.value}>{languageLine}</span>
      </div>
      <div className={styles.divider} />
      <div className={styles.item}>
        <span className={styles.label}>Sentences</span>
        <span className={styles.value}>{sentenceCount} sentences</span>
      </div>
    </div>
  );
}
