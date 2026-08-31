import styles from "./DashboardFooter.module.css";

interface DashboardFooterProps {
  onExport: () => void;
  analysedAtLabel: string;
  model: string;
}

export function DashboardFooter({ onExport, analysedAtLabel, model }: DashboardFooterProps) {
  return (
    <div className={styles.footer}>
      <button type="button" className={styles.exportButton} onClick={onExport}>
        Export JSON
      </button>
      <div className={styles.meta}>
        Model <span className={styles.metaStrong}>{model}</span>
      </div>
      <div className={styles.meta}>
        Analysed <span className={styles.metaStrong}>{analysedAtLabel}</span>
      </div>
      <div className={styles.disclaimer}>Scores are model estimates, not ground truth.</div>
    </div>
  );
}
