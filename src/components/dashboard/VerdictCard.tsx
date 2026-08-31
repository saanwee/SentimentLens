import styles from "./VerdictCard.module.css";

interface VerdictCardProps {
  label: string;
  color: string;
  mixed: boolean;
  scoreText: string;
  verdictNote: string;
  posPct: number;
  neuPct: number;
  negPct: number;
  confidencePct: number;
}

export function VerdictCard({
  label,
  color,
  mixed,
  scoreText,
  verdictNote,
  posPct,
  neuPct,
  negPct,
  confidencePct,
}: VerdictCardProps) {
  return (
    <div className={styles.card} style={{ borderLeftColor: color }}>
      <div>
        <div className={styles.labelRow}>
          <div className={styles.label} style={{ color }}>
            {label}
          </div>
          {mixed && <div className={styles.mixedPill}>Mixed</div>}
        </div>
        <div className={styles.scoreRow}>
          <div className={styles.score}>{scoreText}</div>
          <div className={styles.scoreCaption}>compound, −1 to +1</div>
        </div>
        <div className={styles.note}>{verdictNote}</div>
      </div>

      <div>
        <div className={styles.bar}>
          <div className={styles.segPos} style={{ width: `${posPct}%` }}>
            {posPct}%
          </div>
          <div className={styles.segNeu} style={{ width: `${neuPct}%` }}>
            {neuPct}%
          </div>
          <div className={styles.segNeg} style={{ width: `${negPct}%` }}>
            {negPct}%
          </div>
        </div>
        <div className={styles.legend}>
          <div className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchPos}`} />
            Positive
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchNeu}`} />
            Neutral
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchNeg}`} />
            Negative
          </div>
          <div className={styles.confidence}>
            Confidence <span className={styles.confidenceValue}>{confidencePct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
