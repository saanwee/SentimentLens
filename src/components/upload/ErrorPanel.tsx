import styles from "./ErrorPanel.module.css";

interface ErrorPanelProps {
  onRetry: () => void;
  onLoadSample: () => void;
}

export function ErrorPanel({ onRetry, onLoadSample }: ErrorPanelProps) {
  return (
    <div className={styles.panel}>
      <div className={styles.eyebrow}>Could not parse</div>
      <div className={styles.title}>This file doesn&apos;t look like a conversation export.</div>
      <div className={styles.body}>
        We found no speaker turns. WhatsApp exports look like{" "}
        <span className={styles.code}>[10:02, 31/08/26] Rohan: …</span> and call transcripts use{" "}
        <span className={styles.code}>Agent:</span> prefixes.
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.retryButton} onClick={onRetry}>
          Try another file
        </button>
        <button type="button" className={styles.sampleLink} onClick={onLoadSample}>
          use a sample instead
        </button>
      </div>
    </div>
  );
}
