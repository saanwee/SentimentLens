import type { DriverItem } from "@/lib/types";
import styles from "./DriversPanel.module.css";

interface DriversPanelProps {
  drivers: DriverItem[];
  focus: number;
  onSelect: (index: number) => void;
}

export function DriversPanel({ drivers, focus, onSelect }: DriversPanelProps) {
  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.title}>Why this score</div>
        <div className={styles.hint}>Highest-impact sentences · click to open in transcript</div>
      </div>
      <div>
        {drivers.map((d) => (
          <div
            key={d.index}
            onClick={() => onSelect(d.index)}
            className={`${styles.row} ${focus === d.index ? styles.rowFocused : ""}`}
          >
            <div className={styles.bar} style={{ background: d.scoreColor }} />
            <div className={styles.body}>
              <div className={styles.text}>&ldquo;{d.text}&rdquo;</div>
              <div className={styles.meta}>
                {d.who} · {d.reason}
              </div>
            </div>
            <div className={styles.score} style={{ color: d.scoreColor }}>
              {d.score}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
